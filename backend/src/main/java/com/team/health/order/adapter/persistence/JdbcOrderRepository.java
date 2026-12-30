package com.team.health.order.adapter.persistence;

import com.team.health.order.application.OrderRepository;
import com.team.health.order.application.OrderService.*;
import com.team.health.order.domain.FulfillmentPolicy;
import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
class JdbcOrderRepository implements OrderRepository {
  private final JdbcClient db;

  private static final String ORDER = """
      SELECT id, don_thuoc_id AS prescription_id, nha_thuoc_id AS branch_id, cach_nhan AS receipt,
             thanh_toan AS payment, dia_chi_giao AS address, trang_thai AS status,
             tong_tien AS total, tao_luc AS created_at, phien_ban_yeu_cau AS requested_version,
             tong_tien_yeu_cau AS expected_total FROM dat_thuoc
      """;

  JdbcOrderRepository(JdbcClient db) {
    this.db = db;
  }

  @Override
  public Optional<UUID> lockBuyer(UUID user) {
    return db.sql("SELECT id FROM nguoi_dung WHERE id = :id FOR UPDATE").param("id", user)
      .query(UUID.class).optional();
  }

  @Override
  public Optional<Header> findByKey(UUID user, UUID key) {
    return db.sql(ORDER + " WHERE nguoi_dung_id = :user AND khoa_chong_trung = :key")
      .param("user", user).param("key", key).query(Header.class).optional();
  }

  @Override
  public Optional<UUID> findBranch(UUID branch) {
    return db.sql("SELECT id FROM nha_thuoc WHERE id = :id").param("id", branch)
      .query(UUID.class).optional();
  }

  @Override
  public List<ApprovedLine> lockApprovedLines(UUID prescription, Set<UUID> lines) {
    return db.sql("""
      SELECT dd.id, dd.thuoc_id AS medicine_id, dd.so_luong_duyet AS approved,
             t.gia AS price, t.ke_don AS prescription
      FROM dong_don_thuoc dd JOIN thuoc t ON t.id = dd.thuoc_id
      WHERE dd.don_thuoc_id = :id AND dd.id IN (:lines)
      ORDER BY dd.thuoc_id, dd.id FOR SHARE OF t
      """).param("id", prescription).param("lines", lines)
      .query(ApprovedLine.class).list();
  }

  @Override
  public UUID create(UUID user, UUID key, Request request, String address, BigDecimal total) {
    return db.sql("""
      INSERT INTO dat_thuoc(nguoi_dung_id, don_thuoc_id, nha_thuoc_id, cach_nhan, thanh_toan,
                            dia_chi_giao, khoa_chong_trung, tong_tien, phien_ban_yeu_cau, tong_tien_yeu_cau)
      VALUES (:user, :rx, :branch, :receipt, :payment, :address, :key, :total, :version, :expectedTotal) RETURNING id
      """).param("user", user).param("rx", request.prescriptionId()).param("branch", request.branchId())
      .param("receipt", request.receipt().name()).param("payment", request.payment().name())
      .param("address", address).param("key", key).param("total", total).param("version", request.approvedVersion())
      .param("expectedTotal", request.expectedTotal()).query(UUID.class).single();
  }

  @Override
  public void insertLine(UUID orderId, ApprovedLine line, int sold, SaleUnit unit, int baseQuantity) {
    db.sql("""
      INSERT INTO dong_dat_thuoc(dat_thuoc_id, dong_don_id, so_luong, don_gia, ma_don_vi, he_so, so_luong_ban)
      VALUES (:order, :line, :quantity, :price, :code, :factor, :sold)
      """).param("order", orderId).param("line", line.id()).param("quantity", baseQuantity)
      .param("price", unit.price()).param("code", unit.code()).param("factor", unit.factor())
      .param("sold", unit.code() == null ? null : sold).update();
  }

  @Override
  public Optional<SaleUnit> lockSaleUnit(UUID medicine, String code) {
    return db.sql("""
        SELECT ma AS code, he_so AS factor, gia AS price
        FROM don_vi_ban WHERE thuoc_id = :medicine AND ma = :code FOR SHARE
        """).param("medicine", medicine).param("code", code).query(SaleUnit.class).optional();
  }

  @Override
  public long quantityAlreadyOrdered(UUID line) {
    return db.sql("""
      SELECT COALESCE(SUM(d.so_luong), 0)
      FROM dong_dat_thuoc d JOIN dat_thuoc o ON o.id = d.dat_thuoc_id
      WHERE d.dong_don_id = :id AND o.trang_thai <> 'DA_HUY'
      """).param("id", line).query(Long.class).single();
  }

  @Override
  public List<Header> list(UUID user, int page) {
    return db.sql(ORDER + " WHERE nguoi_dung_id = :user ORDER BY tao_luc DESC, id LIMIT 24 OFFSET :offset")
      .param("user", user).param("offset", (long) page * 24).query(Header.class).list();
  }

  @Override
  public int markCancelled(UUID user, UUID id) {
    return db.sql("""
      UPDATE dat_thuoc SET trang_thai = 'DA_HUY'
      WHERE id = :id AND nguoi_dung_id = :user AND trang_thai IN ('MOI', 'DANG_CHUAN_BI')
      """).param("id", id).param("user", user).update();
  }

  @Override
  public Optional<Prescription> lockOwnedPrescription(UUID id, UUID user) {
    return db.sql("""
      SELECT loai AS type, trang_thai AS status, ngay_ke AS prescribed_date, version
      FROM don_thuoc WHERE id = :id AND nguoi_dung_id = :user FOR UPDATE
      """).param("id", id).param("user", user).query(Prescription.class).optional();
  }

  @Override
  public Optional<Header> findOwned(UUID user, UUID id) {
    return db.sql(ORDER + " WHERE id = :id AND nguoi_dung_id = :user")
      .param("id", id).param("user", user).query(Header.class).optional();
  }

  @Override
  public List<Line> listLines(UUID order) {
    return db.sql("""
      SELECT dong_don_id AS line_id, coalesce(so_luong_ban, so_luong) AS quantity, don_gia AS unit_price,
             ma_don_vi AS unit_code, he_so AS unit_factor, so_luong AS base_quantity
      FROM dong_dat_thuoc WHERE dat_thuoc_id = :id ORDER BY dong_don_id
      """).param("id", order).query(Line.class).list();
  }

  @Override
  public Optional<Header> lockOrder(UUID id) {
    return db.sql(ORDER + " WHERE id = :id FOR UPDATE").param("id", id).query(Header.class).optional();
  }

  @Override
  public void updateStatus(UUID id, FulfillmentPolicy.Status status) {
    db.sql("UPDATE dat_thuoc SET trang_thai = :status WHERE id = :id")
        .param("status", status.name()).param("id", id).update();
  }
}

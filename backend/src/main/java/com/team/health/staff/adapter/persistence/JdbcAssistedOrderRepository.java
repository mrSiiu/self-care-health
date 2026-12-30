package com.team.health.staff.adapter.persistence;

import com.team.health.order.application.OrderService.Item;
import com.team.health.order.application.OrderService.Quote;
import com.team.health.staff.application.AssistedOrderRepository;
import com.team.health.staff.application.AssistedOrderService.*;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
class JdbcAssistedOrderRepository implements AssistedOrderRepository {
  private static final String SELECT = """
      SELECT a.id, a.nguoi_dung_id AS owner, a.nha_thuoc_id AS branch_id, a.don_thuoc_id AS prescription_id,
             a.phien_ban_duyet AS version, a.tong_bao_gia AS total, a.chi_tai_quay AS pickup_only,
             a.khoa_checkout AS checkout_key, a.dat_thuoc_id AS order_id, a.tao_luc AS created_at,
             (d.trang_thai = 'DA_DUYET' AND d.version = a.phien_ban_duyet
                 AND a.tao_luc >= now() - interval '24 hours'
                 AND (NOT a.chi_tai_quay OR d.ngay_ke >= (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date - 5)) AS current
      FROM de_xuat_dat_ho a JOIN don_thuoc d ON d.id = a.don_thuoc_id
      """;
  private final JdbcClient db;

  JdbcAssistedOrderRepository(JdbcClient db) {
    this.db = db;
  }

  @Override
  public Optional<Header> byKey(UUID staff, UUID key) {
    return db.sql(SELECT + " WHERE a.duoc_si_id = :staff AND a.khoa_chong_trung = :key")
        .param("staff", staff).param("key", key).query(Header.class).optional();
  }

  @Override
  public Optional<Header> create(UUID staff, UUID branch, UUID key, Draft input, Quote quote) {
    return db.sql("""
        INSERT INTO de_xuat_dat_ho(nguoi_dung_id, duoc_si_id, nha_thuoc_id, don_thuoc_id, phien_ban_duyet,
                                  tong_bao_gia, chi_tai_quay, khoa_chong_trung)
        VALUES (:owner, :staff, :branch, :rx, :version, :total, :pickupOnly, :key)
        ON CONFLICT (duoc_si_id, khoa_chong_trung) DO NOTHING RETURNING id
        """).param("owner", input.customerId()).param("staff", staff).param("branch", branch)
        .param("rx", input.prescriptionId()).param("version", input.approvedVersion()).param("total", quote.total())
        .param("pickupOnly", quote.pickupOnly()).param("key", key).query(UUID.class).optional()
        .flatMap(id -> findOwned(input.customerId(), id, false));
  }

  @Override
  public List<Item> items(UUID proposal) {
    return db.sql("""
        SELECT dong_don_id AS line_id, so_luong AS quantity, ma_don_vi AS unit_code
        FROM dong_de_xuat_dat_ho WHERE de_xuat_id = :proposal ORDER BY dong_don_id
        """).param("proposal", proposal).query(Item.class).list();
  }

  @Override
  public void addItems(UUID proposal, List<Item> items) {
    for (Item item : items) {
      db.sql("""
          INSERT INTO dong_de_xuat_dat_ho(de_xuat_id, dong_don_id, so_luong, ma_don_vi)
          VALUES (:id, :line, :quantity, :unit)
          """).param("id", proposal).param("line", item.lineId()).param("quantity", item.quantity())
          .param("unit", item.unitCode()).update();
    }
  }

  @Override
  public Optional<Header> findOwned(UUID owner, UUID proposal, boolean lock) {
    return db.sql(SELECT + " WHERE a.id = :id AND a.nguoi_dung_id = :owner" + (lock ? " FOR UPDATE OF a" : ""))
        .param("owner", owner).param("id", proposal).query(Header.class).optional();
  }

  @Override
  public List<Header> listOwned(UUID owner, long offset) {
    return db.sql(SELECT + " WHERE a.nguoi_dung_id = :owner ORDER BY a.tao_luc DESC, a.id LIMIT 25 OFFSET :offset")
        .param("owner", owner).param("offset", offset).query(Header.class).list();
  }

  @Override
  public void linkOrder(UUID id, UUID order) {
    db.sql("UPDATE de_xuat_dat_ho SET dat_thuoc_id = :order WHERE id = :id")
        .param("order", order).param("id", id).update();
  }
}

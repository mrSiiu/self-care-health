package com.team.health.order.adapter.persistence;

import com.team.health.order.application.CartRepository;
import com.team.health.order.application.CartService.*;
import java.util.List;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
class JdbcCartRepository implements CartRepository {
  private final JdbcClient db;

  JdbcCartRepository(JdbcClient db) {
    this.db = db;
  }

  @Override
  public List<CartLine> lines(UUID owner) {
    return db.sql("""
        SELECT d.id AS prescription_id, c.phien_ban_duyet AS approved_version, c.nha_thuoc_id AS branch_id,
               c.cach_nhan AS receipt, c.thanh_toan AS payment, l.id AS line_id, t.id AS medicine_id, t.ten AS name,
               c.so_luong AS quantity, c.ma_don_vi AS unit_code, coalesce(u.he_so, 1) AS unit_factor,
               CASE WHEN c.ma_don_vi IS NULL THEN t.gia ELSE u.gia END AS unit_price,
               d.trang_thai = 'DA_DUYET' AND d.version = c.phien_ban_duyet AND NOT t.ke_don AND
                 CASE WHEN c.ma_don_vi IS NULL THEN t.gia IS NOT NULL ELSE u.gia IS NOT NULL END AND
                 c.so_luong::bigint * coalesce(u.he_so, 1) <= least(l.so_luong_duyet - used.quantity, stock.quantity) AS eligible
        FROM dong_gio_thuoc c JOIN dong_don_thuoc l ON l.id = c.dong_don_id
        JOIN don_thuoc d ON d.id = l.don_thuoc_id JOIN thuoc t ON t.id = l.thuoc_id
        LEFT JOIN don_vi_ban u ON u.thuoc_id = t.id AND u.ma = c.ma_don_vi
        CROSS JOIN LATERAL (
          SELECT coalesce(sum(x.so_luong), 0) AS quantity
          FROM dong_dat_thuoc x JOIN dat_thuoc o ON o.id = x.dat_thuoc_id
          WHERE x.dong_don_id = l.id AND o.trang_thai <> 'DA_HUY'
        ) used
        CROSS JOIN LATERAL (
          SELECT coalesce(sum(k.so_luong), 0) AS quantity FROM ton_kho k
          WHERE k.nha_thuoc_id = c.nha_thuoc_id AND k.thuoc_id = t.id
            AND k.han_dung >= (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date
        ) stock
        WHERE c.nguoi_dung_id = :owner AND d.nguoi_dung_id = :owner
        ORDER BY d.id, c.nha_thuoc_id, c.cach_nhan, c.thanh_toan, l.thu_tu
        """).param("owner", owner).query(CartLine.class).list();
  }

  @Override
  public List<Pending> pending(UUID owner) {
    return db.sql("""
        SELECT id AS prescription_id, version, trang_thai AS status FROM don_thuoc
        WHERE nguoi_dung_id = :owner AND loai = 'DON_BAC_SI'
          AND trang_thai IN ('DANG_DOC','CHO_XAC_NHAN','CHO_DUYET')
        ORDER BY tao_luc DESC, id
        """).param("owner", owner).query(Pending.class).list();
  }

  @Override
  public List<OfferLine> offers(UUID owner) {
    return db.sql("""
        SELECT d.id AS prescription_id, d.version AS approved_version, l.id AS line_id,
               t.id AS medicine_id, t.ten AS name, l.so_luong_duyet - used.quantity AS remaining_base_quantity
        FROM de_xuat_giu_thuoc a JOIN don_thuoc d ON d.id = a.don_thuoc_id AND d.version = a.phien_ban_duyet
        JOIN dong_don_thuoc l ON l.don_thuoc_id = d.id JOIN thuoc t ON t.id = l.thuoc_id
        CROSS JOIN LATERAL (
          SELECT coalesce(sum(x.so_luong), 0) AS quantity
          FROM dong_dat_thuoc x JOIN dat_thuoc o ON o.id = x.dat_thuoc_id
          WHERE x.dong_don_id = l.id AND o.trang_thai <> 'DA_HUY'
        ) used
        WHERE d.nguoi_dung_id = :owner AND d.trang_thai = 'DA_DUYET' AND d.loai = 'DON_BAC_SI'
          AND d.ngay_ke >= (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date - 5
          AND t.ke_don AND l.so_luong_duyet > used.quantity
        ORDER BY d.tao_luc DESC, d.id, l.thu_tu
        """).param("owner", owner).query(OfferLine.class).list();
  }

  @Override
  public List<OfferLine> otcOptions(UUID owner, UUID medicine) {
    return db.sql("""
        SELECT d.id AS prescription_id, d.version AS approved_version, l.id AS line_id,
               t.id AS medicine_id, t.ten AS name, l.so_luong_duyet - used.quantity AS remaining_base_quantity
        FROM don_thuoc d JOIN dong_don_thuoc l ON l.don_thuoc_id = d.id JOIN thuoc t ON t.id = l.thuoc_id
        CROSS JOIN LATERAL (
          SELECT coalesce(sum(x.so_luong), 0) AS quantity
          FROM dong_dat_thuoc x JOIN dat_thuoc o ON o.id = x.dat_thuoc_id
          WHERE x.dong_don_id = l.id AND o.trang_thai <> 'DA_HUY'
        ) used
        WHERE d.nguoi_dung_id = :owner AND d.trang_thai = 'DA_DUYET' AND t.id = :medicine
          AND NOT t.ke_don AND l.so_luong_duyet > used.quantity
        ORDER BY d.tao_luc DESC, d.id, l.thu_tu
        """).param("owner", owner).param("medicine", medicine).query(OfferLine.class).list();
  }

  @Override
  public void save(UUID owner, UUID line, Selection input) {
    db.sql("""
        INSERT INTO dong_gio_thuoc(nguoi_dung_id, dong_don_id, nha_thuoc_id, phien_ban_duyet, cach_nhan, thanh_toan,
                                   ma_don_vi, so_luong)
        VALUES (:owner, :line, :branch, :version, :receipt, :payment, :unit, :quantity)
        ON CONFLICT (nguoi_dung_id, dong_don_id) DO UPDATE
        SET nha_thuoc_id = excluded.nha_thuoc_id, phien_ban_duyet = excluded.phien_ban_duyet,
            cach_nhan = excluded.cach_nhan, thanh_toan = excluded.thanh_toan,
            ma_don_vi = excluded.ma_don_vi, so_luong = excluded.so_luong
        """).param("owner", owner).param("line", line).param("branch", input.branchId())
        .param("version", input.approvedVersion()).param("receipt", input.receipt().name())
        .param("payment", input.payment().name()).param("unit", input.unitCode()).param("quantity", input.quantity()).update();
  }

  @Override
  public void remove(UUID owner, UUID line) {
    db.sql("DELETE FROM dong_gio_thuoc WHERE nguoi_dung_id = :owner AND dong_don_id = :line")
        .param("owner", owner).param("line", line).update();
  }

  @Override
  public void removeOrdered(UUID owner, UUID order) {
    db.sql("""
        DELETE FROM dong_gio_thuoc c USING dat_thuoc o, dong_dat_thuoc l
        WHERE o.id = :order AND o.nguoi_dung_id = :owner AND c.nguoi_dung_id = :owner
          AND l.dat_thuoc_id = o.id AND l.dong_don_id = c.dong_don_id AND c.nha_thuoc_id = o.nha_thuoc_id
          AND c.cach_nhan = o.cach_nhan AND c.thanh_toan = o.thanh_toan
          AND c.phien_ban_duyet = o.phien_ban_yeu_cau AND c.so_luong = coalesce(l.so_luong_ban, l.so_luong)
          AND c.ma_don_vi IS NOT DISTINCT FROM l.ma_don_vi
        """).param("owner", owner).param("order", order).update();
  }
}

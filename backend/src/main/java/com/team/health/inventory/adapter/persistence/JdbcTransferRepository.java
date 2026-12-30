package com.team.health.inventory.adapter.persistence;

import com.team.health.inventory.application.TransferRepository;
import com.team.health.inventory.application.TransferService.*;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
class JdbcTransferRepository implements TransferRepository {
  private static final String SELECT = """
      SELECT p.id, p.noi_xuat_id AS source, p.noi_nhan_id AS destination, p.lo_nguon_id AS source_lot,
             l.thuoc_id AS medicine_id, l.so_lo AS batch, l.han_dung AS expires_on,
             p.so_luong AS quantity, p.trang_thai AS status, p.tao_luc AS created_at,
             p.xuat_luc AS dispatched_at, p.nhan_luc AS received_at
      FROM chuyen_lo_noi_bo p JOIN ton_kho l ON l.id = p.lo_nguon_id
      """;
  private final JdbcClient db;

  JdbcTransferRepository(JdbcClient db) {
    this.db = db;
  }

  @Override
  public Optional<Transfer> byKey(UUID staff, UUID key) {
    return db.sql(SELECT + " WHERE p.nguoi_tao_id = :staff AND p.khoa_chong_trung = :key")
        .param("staff", staff).param("key", key).query(Transfer.class).optional();
  }

  @Override
  public Optional<Transfer> find(UUID branch, UUID id, boolean lock) {
    return db.sql(SELECT + " WHERE p.id = :id AND :branch IN (p.noi_xuat_id, p.noi_nhan_id)"
        + (lock ? " FOR UPDATE OF p" : "")).param("id", id).param("branch", branch).query(Transfer.class).optional();
  }

  @Override
  public List<Transfer> list(UUID branch, long offset) {
    return db.sql(SELECT + """
        WHERE :branch IN (p.noi_xuat_id, p.noi_nhan_id)
        ORDER BY p.tao_luc DESC, p.id LIMIT 25 OFFSET :offset
        """).param("branch", branch).param("offset", offset).query(Transfer.class).list();
  }

  @Override
  public Optional<Transfer> create(UUID staff, UUID branch, UUID key, Draft input) {
    db.sql("""
        INSERT INTO chuyen_lo_noi_bo(noi_xuat_id, noi_nhan_id, lo_nguon_id, nguoi_tao_id, so_luong, khoa_chong_trung)
        SELECT :branch, b.id, l.id, :staff, :quantity, :key
        FROM ton_kho l CROSS JOIN nha_thuoc b
        WHERE l.id = :lot AND l.nha_thuoc_id = :branch AND b.id = :destination
        ON CONFLICT (nguoi_tao_id, khoa_chong_trung) DO NOTHING
        """).param("branch", branch).param("destination", input.destination()).param("lot", input.sourceLot())
        .param("staff", staff).param("quantity", input.quantity()).param("key", key).update();
    return byKey(staff, key);
  }

  @Override
  public boolean debit(Transfer transfer) {
    return db.sql("""
        UPDATE ton_kho SET so_luong = so_luong - :quantity
        WHERE id = :lot AND nha_thuoc_id = :branch AND so_luong >= :quantity
          AND han_dung >= (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date
        """).param("quantity", transfer.quantity()).param("lot", transfer.sourceLot())
        .param("branch", transfer.source()).update() == 1;
  }

  @Override
  public boolean credit(Transfer transfer) {
    return db.sql("""
        INSERT INTO ton_kho(nha_thuoc_id, thuoc_id, so_lo, han_dung, so_luong)
        SELECT :destination, thuoc_id, so_lo, han_dung, :quantity FROM ton_kho
        WHERE id = :lot AND han_dung >= (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date
        ON CONFLICT (nha_thuoc_id, thuoc_id, so_lo) DO UPDATE SET so_luong = ton_kho.so_luong + excluded.so_luong
        WHERE ton_kho.han_dung = excluded.han_dung AND ton_kho.so_luong::bigint + excluded.so_luong <= 2147483647
        """).param("destination", transfer.destination()).param("quantity", transfer.quantity())
        .param("lot", transfer.sourceLot()).update() == 1;
  }

  @Override
  public void dispatched(UUID id, UUID staff) {
    db.sql("UPDATE chuyen_lo_noi_bo SET trang_thai = 'IN_TRANSIT', xuat_luc = now(), nguoi_xuat_id = :staff WHERE id = :id")
        .param("id", id).param("staff", staff).update();
  }

  @Override
  public void received(UUID id, UUID staff) {
    db.sql("UPDATE chuyen_lo_noi_bo SET trang_thai = 'RECEIVED', nhan_luc = now(), nguoi_nhan_id = :staff WHERE id = :id")
        .param("id", id).param("staff", staff).update();
  }

  @Override
  public void cancelled(UUID id) {
    db.sql("UPDATE chuyen_lo_noi_bo SET trang_thai = 'CANCELLED' WHERE id = :id").param("id", id).update();
  }
}

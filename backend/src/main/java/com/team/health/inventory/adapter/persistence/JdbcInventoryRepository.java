package com.team.health.inventory.adapter.persistence;

import com.team.health.inventory.application.InventoryRepository;
import com.team.health.inventory.application.InventoryService.*;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
class JdbcInventoryRepository implements InventoryRepository {
  private final JdbcClient db;

  JdbcInventoryRepository(JdbcClient db) {
    this.db = db;
  }

  @Override
  public List<Lot> lockAvailableLots(UUID branch, UUID medicine) {
    return db.sql("""
      SELECT id, so_luong AS quantity FROM ton_kho
      WHERE nha_thuoc_id = :branch AND thuoc_id = :medicine AND so_luong > 0
      AND han_dung >= (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date
      ORDER BY han_dung, id FOR UPDATE
      """).param("branch", branch).param("medicine", medicine).query(Lot.class).list();
  }

  @Override
  public long available(UUID branch, UUID medicine) {
    return db.sql("""
      SELECT coalesce(sum(so_luong), 0) FROM ton_kho
      WHERE nha_thuoc_id = :branch AND thuoc_id = :medicine
        AND han_dung >= (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date
      """).param("branch", branch).param("medicine", medicine).query(Long.class).single();
  }

  @Override
  public void decreaseStock(Lot lot, int picked) {
    db.sql("UPDATE ton_kho SET so_luong = so_luong - :qty WHERE id = :id")
      .param("qty", picked).param("id", lot.id()).update();
  }

  @Override
  public void recordAllocation(UUID order, UUID line, Lot lot, int picked) {
    db.sql("""
      INSERT INTO xuat_lo(dat_thuoc_id, dong_don_id, ton_kho_id, so_luong)
      VALUES (:order, :line, :lot, :qty)
      """).param("order", order).param("line", line).param("lot", lot.id()).param("qty", picked).update();
  }

  @Override
  public void lockAllocatedLots(UUID id) {
    db.sql("""
      SELECT k.id FROM ton_kho k WHERE EXISTS (
        SELECT 1 FROM xuat_lo x WHERE x.dat_thuoc_id = :id AND x.ton_kho_id = k.id AND x.hoan_luc IS NULL
      )
      ORDER BY k.thuoc_id, k.han_dung, k.id FOR UPDATE
      """).param("id", id).query(UUID.class).list();
  }

  @Override
  public void returnAllocatedStock(UUID id) {
    db.sql("""
      WITH returned AS (
        UPDATE xuat_lo SET hoan_luc = now() WHERE dat_thuoc_id = :id AND hoan_luc IS NULL
        RETURNING ton_kho_id, so_luong
      ), totals AS (
        SELECT ton_kho_id, SUM(so_luong) AS quantity FROM returned GROUP BY ton_kho_id
      )
      UPDATE ton_kho k SET so_luong = k.so_luong + totals.quantity FROM totals WHERE k.id = totals.ton_kho_id
      """).param("id", id).update();
  }

  @Override
  public Optional<UUID> createLot(NewLot input) {
    return db.sql("""
        INSERT INTO ton_kho(nha_thuoc_id, thuoc_id, so_lo, han_dung, so_luong)
        SELECT n.id, t.id, :lot, :expires, :quantity FROM nha_thuoc n CROSS JOIN thuoc t
        WHERE n.id = :branch AND t.id = :medicine RETURNING id
        """).param("branch", input.branchId()).param("medicine", input.medicineId()).param("lot", input.lot().strip())
        .param("expires", input.expiresOn()).param("quantity", input.quantity()).query(UUID.class).optional();
  }

  @Override
  public boolean adjustLot(UUID id, QuantityChange input) {
    return db.sql("""
        UPDATE ton_kho SET so_luong = :quantity WHERE id = :id AND so_luong = :expected
        """).param("id", id).param("quantity", input.quantity()).param("expected", input.expected()).update() == 1;
  }

  @Override
  public boolean lotExists(UUID id) {
    return db.sql("SELECT EXISTS (SELECT 1 FROM ton_kho WHERE id = :id)").param("id", id).query(Boolean.class).single();
  }
}

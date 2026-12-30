package com.team.health.cabinet.adapter.persistence;

import com.team.health.cabinet.application.CabinetRepository;
import com.team.health.cabinet.application.CabinetService.*;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
class JdbcCabinetRepository implements CabinetRepository {
  private final JdbcClient db;

  JdbcCabinetRepository(JdbcClient db) {
    this.db = db;
  }

  @Override
  public List<Entry> list(UUID owner) {
    return db.sql("""
        SELECT c.id, t.id AS medicine_id, t.ten AS name, c.so_luong_con AS remaining,
               c.han_dung AS expires_on, c.trang_thai AS status
        FROM tu_thuoc c JOIN thuoc t ON t.id = c.thuoc_id
        WHERE c.nguoi_dung_id = :owner ORDER BY t.ten, c.id
        """).param("owner", owner).query(Entry.class).list();
  }

  @Override
  public List<Overlap> overlaps(UUID owner) {
    return db.sql("""
        SELECT h.id AS ingredient_id, h.ten AS ingredient, count(DISTINCT c.thuoc_id) AS medicines
        FROM tu_thuoc c JOIN thuoc_hoat_chat th ON th.thuoc_id = c.thuoc_id
        JOIN hoat_chat h ON h.id = th.hoat_chat_id
        WHERE c.nguoi_dung_id = :owner AND c.trang_thai = 'DANG_DUNG' AND c.so_luong_con > 0
        GROUP BY h.id, h.ten HAVING count(DISTINCT c.thuoc_id) > 1
        ORDER BY h.ten, h.id
        """).param("owner", owner).query(Overlap.class).list();
  }

  @Override
  public Optional<UUID> add(UUID owner, NewEntry input) {
    return db.sql("""
        INSERT INTO tu_thuoc(nguoi_dung_id, thuoc_id, so_luong_con, han_dung, trang_thai)
        SELECT :owner, id, :remaining, :expires, :status FROM thuoc WHERE id = :medicine RETURNING tu_thuoc.id
        """).param("owner", owner).param("medicine", input.medicineId()).param("remaining", input.remaining())
        .param("expires", input.expiresOn()).param("status", input.status().name()).query(UUID.class).optional();
  }

  @Override
  public boolean update(UUID owner, UUID entry, Edit input) {
    return db.sql("""
        UPDATE tu_thuoc SET so_luong_con = :remaining, han_dung = :expires, trang_thai = :status
        WHERE id = :entry AND nguoi_dung_id = :owner
        """).param("owner", owner).param("entry", entry).param("remaining", input.remaining())
        .param("expires", input.expiresOn()).param("status", input.status().name()).update() == 1;
  }

  @Override
  public boolean remove(UUID owner, UUID entry) {
    return db.sql("DELETE FROM tu_thuoc WHERE id = :entry AND nguoi_dung_id = :owner")
        .param("entry", entry).param("owner", owner).update() == 1;
  }
}

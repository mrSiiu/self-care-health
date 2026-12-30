package com.team.health.order.adapter.persistence;

import com.team.health.order.application.PrescriptionEvents;
import java.time.Duration;
import java.util.List;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

@Repository
class JdbcPrescriptionEvents implements PrescriptionEvents {
  private final JdbcClient db;

  JdbcPrescriptionEvents(JdbcClient db) {
    this.db = db;
  }

  @Override
  @Transactional
  public List<Duration> projectBatch() {
    var events = db.sql("""
        SELECT id FROM su_kien_mua_thuoc WHERE xu_ly_luc IS NULL
        ORDER BY tao_luc, id LIMIT 50 FOR UPDATE SKIP LOCKED
        """).query(UUID.class).list();
    if (events.isEmpty()) {
      return List.of();
    }

    db.sql("""
        INSERT INTO de_xuat_giu_thuoc(don_thuoc_id, phien_ban_duyet)
        SELECT d.id, d.version FROM su_kien_mua_thuoc s
        JOIN don_thuoc d ON d.id = s.doi_tuong_id AND d.version = s.phien_ban
        WHERE s.id IN (:events) AND s.loai = 'PrescriptionReviewed' AND d.trang_thai = 'DA_DUYET'
          AND d.loai = 'DON_BAC_SI'
        FOR SHARE OF d
        ON CONFLICT DO NOTHING
        """).param("events", events).update();
    db.sql("""
        DELETE FROM de_xuat_giu_thuoc a USING su_kien_mua_thuoc s
        WHERE s.id IN (:events) AND s.loai = 'PrescriptionRevoked'
          AND a.don_thuoc_id = s.doi_tuong_id AND a.phien_ban_duyet < s.phien_ban
        """).param("events", events).update();
    return db.sql("""
        UPDATE su_kien_mua_thuoc SET xu_ly_luc = statement_timestamp() WHERE id IN (:events)
        RETURNING greatest(0, extract(epoch FROM (xu_ly_luc - tao_luc)) * 1000)::bigint
        """).param("events", events).query(Long.class).list().stream().map(Duration::ofMillis).toList();
  }
}

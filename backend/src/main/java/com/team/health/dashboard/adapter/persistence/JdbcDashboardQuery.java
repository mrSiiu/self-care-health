package com.team.health.dashboard.adapter.persistence;

import com.team.health.dashboard.application.DashboardQuery;
import java.time.OffsetDateTime;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
class JdbcDashboardQuery implements DashboardQuery {
  private final JdbcClient db;

  JdbcDashboardQuery(JdbcClient db) {
    this.db = db;
  }

  @Override
  public Dashboard load(UUID owner) {
    return db.sql("""
        WITH next_dose AS (
          SELECT l.id, coalesce(t.ten, dd.ten_ai_doc) AS medicine, l.du_kien_luc
          FROM lieu_uong l JOIN lich_uong s ON s.id = l.lich_uong_id
          JOIN dong_don_thuoc dd ON dd.id = s.dong_don_id JOIN don_thuoc d ON d.id = dd.don_thuoc_id
          LEFT JOIN thuoc t ON t.id = dd.thuoc_id
          WHERE d.nguoi_dung_id = :owner AND d.trang_thai NOT IN ('TU_CHOI', 'KHUYEN_DI_KHAM')
            AND l.trang_thai = 'CHO' AND l.du_kien_luc >= now()
          ORDER BY l.du_kien_luc, l.id LIMIT 1
        )
        SELECT n.id, n.medicine, n.du_kien_luc,
          (SELECT count(*) FROM don_thuoc WHERE nguoi_dung_id = :owner
           AND trang_thai IN ('DANG_DOC', 'CHO_XAC_NHAN', 'CHO_DUYET')) AS pending_prescriptions,
          (SELECT count(*) FROM dat_thuoc WHERE nguoi_dung_id = :owner
           AND trang_thai NOT IN ('HOAN_TAT', 'DA_HUY')) AS active_orders,
          (SELECT count(*) FROM tu_thuoc WHERE nguoi_dung_id = :owner
           AND trang_thai = 'DANG_DUNG' AND so_luong_con > 0) AS cabinet_items
        FROM (SELECT 1) summary LEFT JOIN next_dose n ON true
        """).param("owner", owner).query((row, index) -> {
          UUID id = row.getObject("id", UUID.class);
          var next = id == null ? null : new NextDose(id, row.getString("medicine"),
              row.getObject("du_kien_luc", OffsetDateTime.class));
          return new Dashboard(next, row.getLong("pending_prescriptions"),
              row.getLong("active_orders"), row.getLong("cabinet_items"));
        }).single();
  }
}

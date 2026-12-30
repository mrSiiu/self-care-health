package com.team.health.reminder.adapter.persistence;

import com.team.health.reminder.application.ReminderRepository;
import com.team.health.reminder.application.ReminderService.*;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.util.Arrays;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
class JdbcReminderRepository implements ReminderRepository {
  private final JdbcClient db;
  private final JdbcTemplate batches;

  JdbcReminderRepository(JdbcClient db, JdbcTemplate batches) {
    this.db = db;
    this.batches = batches;
  }

  @Override
  public Optional<Prescription> lockOwnedPrescription(UUID prescription, UUID owner) {
    return db.sql("""
        SELECT d.trang_thai AS status, u.mui_gio AS zone
        FROM don_thuoc d JOIN nguoi_dung u ON u.id = d.nguoi_dung_id
        WHERE d.id = :prescription AND d.nguoi_dung_id = :owner FOR UPDATE OF d
        """).param("prescription", prescription).param("owner", owner).query(Prescription.class).optional();
  }

  @Override
  public Optional<PrescriptionLine> findLine(UUID prescription, UUID line) {
    return db.sql("""
        SELECT da_xac_nhan AS confirmed, so_luong_duyet AS approved_quantity
        FROM dong_don_thuoc WHERE id = :line AND don_thuoc_id = :prescription
        """).param("line", line).param("prescription", prescription).query(PrescriptionLine.class).optional();
  }

  @Override
  public Optional<SavedSchedule> findSchedule(UUID line) {
    return db.sql("""
        SELECT id, bat_dau, so_ngay, mui_gio, array_to_string(gio_uong, ',') AS times
        FROM lich_uong WHERE dong_don_id = :line
        """).param("line", line).query((row, index) ->
        new SavedSchedule(row.getObject("id", UUID.class), row.getObject("bat_dau", LocalDate.class),
            row.getInt("so_ngay"), row.getString("mui_gio"),
            Arrays.stream(row.getString("times").split(",")).map(LocalTime::parse).toList())).optional();
  }

  @Override
  public UUID addSchedule(Schedule input, String zone) {
    String times = input.times().stream().map(LocalTime::toString).collect(Collectors.joining(","));
    return db.sql("""
        INSERT INTO lich_uong(dong_don_id, bat_dau, so_ngay, gio_uong, mui_gio)
        VALUES (:line, :start, :days, string_to_array(:times, ',')::time[], :zone) RETURNING id
        """).param("line", input.lineId()).param("start", input.start()).param("days", input.days())
        .param("times", times).param("zone", zone).query(UUID.class).single();
  }

  @Override
  public void addDoses(UUID schedule, List<OffsetDateTime> doses) {
    batches.batchUpdate("INSERT INTO lieu_uong(lich_uong_id, du_kien_luc) VALUES (?, ?)",
        doses, 100, (statement, time) -> {
          statement.setObject(1, schedule);
          statement.setObject(2, time);
        });
  }

  @Override
  public List<Dose> list(UUID owner, LocalDate from, LocalDate to) {
    return db.sql("""
        SELECT l.id, s.id AS schedule_id, dd.id AS line_id, coalesce(t.ten, dd.ten_ai_doc) AS medicine,
               l.du_kien_luc AS due_at, l.trang_thai AS status, l.ghi_nhan_luc AS taken_at,
               dd.lieu_moi_lan AS dose_per_time, dd.cach_dung_goc AS usage
        FROM lieu_uong l JOIN lich_uong s ON s.id = l.lich_uong_id
        JOIN dong_don_thuoc dd ON dd.id = s.dong_don_id JOIN don_thuoc d ON d.id = dd.don_thuoc_id
        LEFT JOIN thuoc t ON t.id = dd.thuoc_id
        WHERE d.nguoi_dung_id = :owner AND d.trang_thai = 'DA_DUYET'
          AND (l.du_kien_luc AT TIME ZONE s.mui_gio)::date BETWEEN :from AND :to
        ORDER BY l.du_kien_luc, l.id
        """).param("owner", owner).param("from", from).param("to", to).query(Dose.class).list();
  }

  @Override
  public Optional<Dose> markTaken(UUID owner, UUID dose) {
    return db.sql("""
        UPDATE lieu_uong l SET trang_thai = 'DA_UONG',
          ghi_nhan_luc = CASE WHEN l.trang_thai = 'DA_UONG' THEN l.ghi_nhan_luc ELSE now() END
        FROM lich_uong s JOIN dong_don_thuoc dd ON dd.id = s.dong_don_id
        JOIN don_thuoc d ON d.id = dd.don_thuoc_id LEFT JOIN thuoc t ON t.id = dd.thuoc_id
        WHERE l.lich_uong_id = s.id AND l.id = :dose AND d.nguoi_dung_id = :owner
          AND d.trang_thai = 'DA_DUYET'
        RETURNING l.id, s.id AS schedule_id, dd.id AS line_id, coalesce(t.ten, dd.ten_ai_doc) AS medicine,
                  l.du_kien_luc AS due_at, l.trang_thai AS status, l.ghi_nhan_luc AS taken_at,
               dd.lieu_moi_lan AS dose_per_time, dd.cach_dung_goc AS usage
        """).param("owner", owner).param("dose", dose).query(Dose.class).optional();
  }
}

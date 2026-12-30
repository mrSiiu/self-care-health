package com.team.health.prescription.adapter.persistence;

import com.team.health.prescription.application.PrescriptionReader.*;
import com.team.health.prescription.application.PrescriptionRepository;
import com.team.health.prescription.application.PrescriptionService.*;
import com.team.health.prescription.domain.DosageInstruction;
import com.team.health.prescription.domain.LineContent;
import com.team.health.prescription.domain.ReadingPolicy;
import java.math.BigDecimal;
import java.sql.Types;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
class JdbcPrescriptionRepository implements PrescriptionRepository {
  private final JdbcClient db;

  private static final String HEADER = """
      SELECT id, nguoi_dung_id AS owner, loai AS type, trang_thai AS status,
             ngay_ke AS prescribed_date, anh_key AS image_key, version, ly_do AS reason
      FROM don_thuoc
      """;

  JdbcPrescriptionRepository(JdbcClient db) {
    this.db = db;
  }

  @Override
  public UUID createDraft(UUID owner, String key) {
    return db.sql("""
      INSERT INTO don_thuoc(nguoi_dung_id, loai, trang_thai, anh_key)
      VALUES (:owner, 'DON_BAC_SI', 'CHO_XAC_NHAN', :key) RETURNING id
      """).param("owner", owner).param("key", key).query(UUID.class).single();
  }

  @Override
  public List<ListEntry> list(UUID owner, int page) {
    return db.sql("""
      SELECT id, loai AS type, trang_thai AS status, tao_luc AS created_at, version
      FROM don_thuoc WHERE nguoi_dung_id = :owner
      ORDER BY tao_luc DESC, id LIMIT 24 OFFSET :offset
      """).param("owner", owner).param("offset", (long) page * 24).query(ListEntry.class).list();
  }

  @Override
  public void clearDraftLines(UUID id) {
    db.sql("DELETE FROM dong_don_thuoc WHERE don_thuoc_id = :id").param("id", id).update();
  }

  @Override
  public void insertDraftLine(UUID id, int index, MergedLine line) {
    insertLine(line.id(), id, index, line.content(), line.confidence(), line.boundingBox(), line.edited());
  }

  @Override
  public boolean hasReading(UUID id) {
    return db.sql("SELECT ket_qua_ai IS NOT NULL FROM don_thuoc WHERE id = :id")
      .param("id", id).query(Boolean.class).single();
  }

  @Override
  public void insertReadLine(UUID id, int index, ReadLine line) {
    var instruction = new DosageInstruction(line.dosePerTime(), line.timesPerDay(), line.days(), line.usage());
    insertLine(UUID.randomUUID(), id, index, new LineContent(line.name(), line.quantity(), instruction),
        line.confidence(), line.boundingBox(), false);
  }

  private void insertLine(UUID line, UUID prescription, int index, LineContent content, BigDecimal confidence,
                          String boundingBox, boolean edited) {
    var instruction = content.instruction();
    db.sql("""
      INSERT INTO dong_don_thuoc(id, don_thuoc_id, thu_tu, ten_ai_doc, so_luong_ke, cach_dung_goc,
                                 lieu_moi_lan, so_lan_ngay, so_ngay, tin_cay, khung_chu, da_sua)
      VALUES (:line, :id, :index, :name, :quantity, :usage, :dose, :times, :days, :confidence, :box::jsonb, :edited)
      """).param("line", line).param("id", prescription).param("index", index).param("name", content.name())
      .param("quantity", content.quantity(), Types.INTEGER).param("usage", instruction.usage())
      .param("dose", instruction.dosePerTime()).param("times", instruction.timesPerDay(), Types.SMALLINT)
      .param("days", instruction.days(), Types.SMALLINT).param("confidence", confidence, Types.NUMERIC)
      .param("box", boundingBox, Types.VARCHAR).param("edited", edited).update();
  }

  @Override
  public void saveReading(UUID id, Reading reading) {
    db.sql("""
      UPDATE don_thuoc SET ket_qua_ai = :raw::jsonb, ai_doc_luc = now(), phien_ban_mo_hinh = :model,
          ngay_ke = :date, version = version + 1
      WHERE id = :id
      """).param("raw", reading.rawJson()).param("model", reading.modelVersion())
      .param("date", ReadingPolicy.plausibleDate(reading.prescribedDate()), Types.DATE).param("id", id).update();
  }

  @Override
  public void updateDraftDate(UUID id, Draft draft) {
    db.sql("UPDATE don_thuoc SET ngay_ke = :date, version = version + 1 WHERE id = :id")
      .param("date", draft.prescribedDate()).param("id", id).update();
  }

  @Override
  public int confirmLines(UUID id) {
    return db.sql("UPDATE dong_don_thuoc SET da_xac_nhan = true WHERE don_thuoc_id = :id")
      .param("id", id).update();
  }

  @Override
  public void submitForReview(UUID id) {
    db.sql("""
      UPDATE don_thuoc SET trang_thai = 'CHO_DUYET', xac_nhan_luc = now(), version = version + 1
      WHERE id = :id
      """).param("id", id).update();
  }

  @Override
  public List<QueueEntry> queue() {
    return db.sql("""
      SELECT id, tao_luc AS created_at, loai AS type, version
      FROM don_thuoc
      WHERE trang_thai = 'CHO_DUYET' AND (nhan_duyet_den IS NULL OR nhan_duyet_den <= now())
      ORDER BY tao_luc, id LIMIT 100
      """).query(QueueEntry.class).list();
  }

  @Override
  public int claim(UUID id, UUID pharmacist) {
    return db.sql("""
      UPDATE don_thuoc SET nguoi_nhan_duyet_id = :staff, nhan_duyet_den = now() + interval '15 minutes'
      WHERE id = :id AND trang_thai = 'CHO_DUYET' AND
            (nguoi_nhan_duyet_id = :staff OR nhan_duyet_den IS NULL OR nhan_duyet_den <= now())
      """).param("staff", pharmacist).param("id", id).update();
  }

  @Override
  public void saveDecision(UUID id, UUID pharmacist, Decision decision) {
    db.sql("""
      UPDATE don_thuoc SET trang_thai = :status, duoc_si_id = :staff, duyet_luc = now(),
          ly_do = :reason, version = version + 1, nguoi_nhan_duyet_id = NULL, nhan_duyet_den = NULL
      WHERE id = :id
      """).param("status", decision.status().name()).param("staff", pharmacist)
      .param("reason", decision.reason()).param("id", id).update();
  }

  @Override
  public Optional<Header> lockForRejection(UUID id, UUID pharmacist) {
    return db.sql(HEADER + """
      WHERE id = :id AND (
        (trang_thai = 'CHO_DUYET' AND nguoi_nhan_duyet_id = :staff AND nhan_duyet_den > now())
        OR (trang_thai = 'DA_DUYET' AND duoc_si_id = :staff)
      ) FOR UPDATE
      """).param("id", id).param("staff", pharmacist)
      .query(Header.class).optional();
  }

  @Override
  public int approveLine(UUID id, ReviewLine item) {
    return db.sql("""
      UPDATE dong_don_thuoc SET thuoc_id = :medicine, so_luong_duyet = :quantity
      WHERE id = :line AND don_thuoc_id = :id AND da_xac_nhan
      AND (so_luong_ke IS NULL OR so_luong_ke >= :quantity)
      """).param("medicine", item.medicineId()).param("quantity", item.quantity())
      .param("line", item.lineId()).param("id", id).update();
  }

  @Override
  public void correctInstruction(UUID line, DosageInstruction instruction) {
    db.sql("""
      UPDATE dong_don_thuoc SET lieu_moi_lan = :dose, so_lan_ngay = :times, so_ngay = :days,
          cach_dung_goc = :usage, da_sua = true
      WHERE id = :line
      """).param("dose", instruction.dosePerTime()).param("times", instruction.timesPerDay(), Types.SMALLINT)
      .param("days", instruction.days(), Types.SMALLINT).param("usage", instruction.usage())
      .param("line", line).update();
  }

  @Override
  public boolean isApprovedBy(UUID id, UUID pharmacist) {
    return db.sql("""
      SELECT EXISTS (SELECT 1 FROM don_thuoc
                     WHERE id = :id AND trang_thai = 'DA_DUYET' AND duoc_si_id = :staff)
      """).param("id", id).param("staff", pharmacist).query(Boolean.class).single();
  }

  @Override
  public Optional<Header> findOwned(UUID id, UUID owner, boolean lock) {
    return db.sql(HEADER + " WHERE id = :id AND nguoi_dung_id = :owner" + (lock ? " FOR UPDATE" : ""))
      .param("id", id).param("owner", owner).query(Header.class).optional();
  }

  @Override
  public Optional<Header> findClaimed(UUID id, UUID pharmacist, boolean lock) {
    return db.sql(HEADER + """
      WHERE id = :id AND trang_thai = 'CHO_DUYET'
        AND nguoi_nhan_duyet_id = :staff AND nhan_duyet_den > now()
      """ + (lock ? " FOR UPDATE" : ""))
      .param("id", id).param("staff", pharmacist).query(Header.class).optional();
  }

  @Override
  public List<Line> listLines(Header header) {
    return db.sql("""
      SELECT id, ten_ai_doc AS name, thuoc_id AS medicine_id, so_luong_ke AS requested_quantity,
             so_luong_duyet AS approved_quantity, cach_dung_goc AS usage, lieu_moi_lan AS dose_per_time,
             so_lan_ngay AS times_per_day, so_ngay AS days, tin_cay AS confidence,
             khung_chu::text AS bounding_box, da_sua AS edited
      FROM dong_don_thuoc WHERE don_thuoc_id = :id ORDER BY thu_tu
      """).param("id", header.id()).query(Line.class).list();
  }

  @Override
  public void audit(UUID reader, UUID owner, String action) {
    db.sql("INSERT INTO nhat_ky_truy_cap(nguoi_xem_id, chu_ho_so_id, hanh_dong) VALUES (:reader,:owner,:action)")
      .param("reader", reader).param("owner", owner).param("action", action).update();
  }

  @Override
  public UUID createConsultationDraft(UUID owner) {
    return db.sql("""
        INSERT INTO don_thuoc(nguoi_dung_id, loai, trang_thai)
        VALUES (:owner, 'PHIEU_DUOC_SI', 'CHO_XAC_NHAN') RETURNING id
        """).param("owner", owner).query(UUID.class).single();
  }

  @Override
  public boolean insertConsultationLine(UUID prescription, int position, ConsultationLine line) {
    return db.sql("""
        INSERT INTO dong_don_thuoc(don_thuoc_id, thu_tu, ten_ai_doc, thuoc_id, so_luong_ke, cach_dung_goc)
        SELECT :rx, :position, t.ten, t.id, :quantity, :usage
        FROM thuoc t WHERE t.id = :medicine AND NOT t.ke_don
        """).param("rx", prescription).param("position", position).param("quantity", line.quantity())
        .param("usage", line.usage()).param("medicine", line.medicineId()).update() == 1;
  }

  @Override
  public List<SafetyFlag> safetyFlags(UUID owner, List<UUID> medicines) {
    return db.sql("""
        WITH candidates AS (
          SELECT th.hoat_chat_id, count(DISTINCT th.thuoc_id) AS reviewed
          FROM thuoc_hoat_chat th WHERE th.thuoc_id IN (:medicines) GROUP BY th.hoat_chat_id
        ), active_cabinet AS (
          SELECT th.hoat_chat_id, count(DISTINCT c.thuoc_id) AS active
          FROM tu_thuoc c JOIN thuoc_hoat_chat th ON th.thuoc_id = c.thuoc_id
          WHERE c.nguoi_dung_id = :owner AND c.trang_thai = 'DANG_DUNG' AND c.so_luong_con > 0
          GROUP BY th.hoat_chat_id
        )
        SELECT h.id AS ingredient_id, h.ten AS ingredient, a.hoat_chat_id IS NOT NULL AS allergy,
               coalesce(c.active, 0) AS active_medicines, x.reviewed AS reviewed_medicines
        FROM candidates x JOIN hoat_chat h ON h.id = x.hoat_chat_id
        LEFT JOIN active_cabinet c ON c.hoat_chat_id = h.id
        LEFT JOIN di_ung_hoat_chat a ON a.nguoi_dung_id = :owner AND a.hoat_chat_id = h.id
        WHERE a.hoat_chat_id IS NOT NULL OR c.active > 0 OR x.reviewed > 1
        ORDER BY h.ten, h.id
        """).param("owner", owner).param("medicines", medicines).query(SafetyFlag.class).list();
  }
}

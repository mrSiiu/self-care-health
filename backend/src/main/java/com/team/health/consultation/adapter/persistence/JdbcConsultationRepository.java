package com.team.health.consultation.adapter.persistence;

import com.team.health.consultation.application.ConsultationRepository;
import com.team.health.consultation.application.ConsultationService.*;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
class JdbcConsultationRepository implements ConsultationRepository {
  private final JdbcClient db;

  private static final String FIELDS = """
      SELECT id, trang_thai AS status, don_thuoc_id AS prescription_id, tao_luc AS created_at FROM tu_van
      """;

  JdbcConsultationRepository(JdbcClient db) {
    this.db = db;
  }

  @Override
  public List<Consultation> queue(UUID staff) {
    return db.sql(FIELDS + """
      WHERE trang_thai = 'CHO' OR (trang_thai = 'DANG_TU_VAN' AND duoc_si_id = :staff)
      ORDER BY tao_luc, id LIMIT 100
      """).param("staff", staff).query(Consultation.class).list();
  }

  @Override
  public int claim(UUID staff, UUID id) {
    return db.sql("""
      UPDATE tu_van SET trang_thai = 'DANG_TU_VAN', duoc_si_id = :staff
      WHERE id = :id AND trang_thai = 'CHO'
      """).param("staff", staff).param("id", id).update();
  }

  @Override
  public void audit(UUID staff, UUID id) {
    db.sql("""
      INSERT INTO nhat_ky_truy_cap(nguoi_xem_id, chu_ho_so_id, hanh_dong)
      VALUES (:staff, (SELECT nguoi_dung_id FROM tu_van WHERE id = :id), 'XEM_TU_VAN')
      """).param("staff", staff).param("id", id).update();
  }

  @Override
  public List<Message> messages(UUID id) {
    return db.sql("""
      SELECT m.noi_dung AS content, m.tao_luc AS created_at,
             CASE WHEN m.nguoi_gui_id = c.nguoi_dung_id THEN 'NGUOI_DUNG' ELSE 'DUOC_SI' END AS sender_role
      FROM tin_nhan_tu_van m JOIN tu_van c ON c.id = m.tu_van_id
      WHERE m.tu_van_id = :id ORDER BY m.tao_luc, m.id
      """).param("id", id).query(Message.class).list();
  }

  @Override
  public UUID owner(UUID id) {
    return db.sql("SELECT nguoi_dung_id FROM tu_van WHERE id = :id").param("id", id).query(UUID.class).single();
  }

  @Override
  public void linkPrescription(UUID id, UUID prescription) {
    db.sql("UPDATE tu_van SET don_thuoc_id = :rx WHERE id = :id")
      .param("rx", prescription).param("id", id).update();
  }

  @Override
  public Optional<Consultation> findAssigned(UUID staff, UUID id, boolean lock) {
    return db.sql(FIELDS + """
      WHERE id = :id AND duoc_si_id = :staff AND trang_thai = 'DANG_TU_VAN'
      """ + (lock ? " FOR UPDATE" : ""))
      .param("id", id).param("staff", staff).query(Consultation.class).optional();
  }
  @Override
  public UUID openConsultation(UUID user) {
    return db.sql("INSERT INTO tu_van(nguoi_dung_id) VALUES (:user) RETURNING id")
      .param("user", user).query(UUID.class).single();
  }

  @Override
  public void saveSummary(UUID consultation, UUID user, String summary) {
    db.sql("""
      INSERT INTO tin_nhan_tu_van(tu_van_id, nguoi_gui_id, noi_dung) VALUES (:id, :user, :summary)
      """).param("id", consultation).param("user", user).param("summary", summary).update();
  }

  @Override
  public List<Consultation> listOwned(UUID patient, long offset) {
    return db.sql(FIELDS + " WHERE nguoi_dung_id = :patient ORDER BY tao_luc DESC, id LIMIT 24 OFFSET :offset")
        .param("patient", patient).param("offset", offset).query(Consultation.class).list();
  }

  @Override
  public Optional<Consultation> findForPatient(UUID patient, UUID id, boolean lock) {
    return db.sql(FIELDS + " WHERE id = :id AND nguoi_dung_id = :patient" + (lock ? " FOR UPDATE" : ""))
        .param("id", id).param("patient", patient).query(Consultation.class).optional();
  }

  @Override
  public Optional<Consultation> findForPharmacist(UUID pharmacist, UUID id) {
    return db.sql(FIELDS + " WHERE id = :id AND duoc_si_id = :staff")
        .param("id", id).param("staff", pharmacist).query(Consultation.class).optional();
  }

  @Override
  public Message insertMessage(UUID id, UUID sender, String content) {
    return db.sql("""
        INSERT INTO tin_nhan_tu_van(tu_van_id, nguoi_gui_id, noi_dung)
        VALUES (:id, :sender, :content) RETURNING noi_dung AS content, tao_luc AS created_at,
          CASE WHEN :sender = (SELECT nguoi_dung_id FROM tu_van WHERE id = :id)
          THEN 'NGUOI_DUNG' ELSE 'DUOC_SI' END AS sender_role
        """).param("id", id).param("sender", sender).param("content", content).query(Message.class).single();
  }

  @Override
  public boolean close(UUID id, UUID pharmacist) {
    return db.sql("""
        UPDATE tu_van SET trang_thai = 'DA_DONG'
        WHERE id = :id AND duoc_si_id = :staff AND trang_thai IN ('DANG_TU_VAN', 'DA_DONG')
        """).param("id", id).param("staff", pharmacist).update() == 1;
  }
}

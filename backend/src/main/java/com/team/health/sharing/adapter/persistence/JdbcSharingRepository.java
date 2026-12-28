package com.team.health.sharing.adapter.persistence;

import com.team.health.sharing.application.SharingRepository;
import com.team.health.sharing.application.SharingService.*;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
class JdbcSharingRepository implements SharingRepository {
  private final JdbcClient db;

  JdbcSharingRepository(JdbcClient db) {
    this.db = db;
  }

  @Override
  public List<Share> list(UUID patient) {
    return db.sql("""
        SELECT s.bac_si_id AS doctor_id, u.ho_ten AS name, s.trang_thai AS status,
               s.dong_y_luc AS consented_at, s.rut_luc AS revoked_at
        FROM chia_se_bac_si s JOIN nguoi_dung u ON u.id = s.bac_si_id
        WHERE s.nguoi_dung_id = :patient ORDER BY s.dong_y_luc DESC, s.bac_si_id
        """).param("patient", patient).query(Share.class).list();
  }

  @Override
  public boolean doctorAvailable(UUID doctor) {
    return db.sql("""
        SELECT id FROM nguoi_dung WHERE id = :doctor AND vai_tro = 'BAC_SI'
          AND da_xac_minh AND NOT bi_khoa FOR SHARE
        """).param("doctor", doctor).query(UUID.class).optional().isPresent();
  }

  @Override
  public Share invite(UUID patient, UUID doctor) {
    return db.sql("""
        WITH invitation AS (
          INSERT INTO chia_se_bac_si AS s(nguoi_dung_id, bac_si_id) VALUES (:patient, :doctor)
          ON CONFLICT (nguoi_dung_id, bac_si_id) DO UPDATE
          SET trang_thai = CASE WHEN s.trang_thai = 'DA_RUT' THEN 'CHO' ELSE s.trang_thai END,
              dong_y_luc = CASE WHEN s.trang_thai = 'DA_RUT' THEN now() ELSE s.dong_y_luc END,
              rut_luc = NULL
          RETURNING bac_si_id, trang_thai, dong_y_luc, rut_luc
        )
        SELECT i.bac_si_id AS doctor_id, u.ho_ten AS name, i.trang_thai AS status,
               i.dong_y_luc AS consented_at, i.rut_luc AS revoked_at
        FROM invitation i JOIN nguoi_dung u ON u.id = i.bac_si_id
        """).param("patient", patient).param("doctor", doctor).query(Share.class).single();
  }

  @Override
  public boolean revoke(UUID patient, UUID doctor) {
    return db.sql("""
        UPDATE chia_se_bac_si SET trang_thai = 'DA_RUT', rut_luc = coalesce(rut_luc, now())
        WHERE nguoi_dung_id = :patient AND bac_si_id = :doctor
        """).param("patient", patient).param("doctor", doctor).update() == 1;
  }

  @Override
  public boolean accept(UUID doctor, UUID patient) {
    return db.sql("""
        UPDATE chia_se_bac_si SET trang_thai = 'DA_NHAN'
        WHERE nguoi_dung_id = :patient AND bac_si_id = :doctor AND trang_thai IN ('CHO', 'DA_NHAN')
        """).param("patient", patient).param("doctor", doctor).update() == 1;
  }

  @Override
  public List<Patient> patients(UUID doctor) {
    return db.sql("""
        SELECT u.id, u.ho_ten AS name FROM chia_se_bac_si s JOIN nguoi_dung u ON u.id = s.nguoi_dung_id
        WHERE s.bac_si_id = :doctor AND s.trang_thai = 'DA_NHAN' ORDER BY u.ho_ten, u.id
        """).param("doctor", doctor).query(Patient.class).list();
  }

  @Override
  public Optional<Patient> lockAccepted(UUID doctor, UUID patient) {
    return db.sql("""
        SELECT u.id, u.ho_ten AS name FROM chia_se_bac_si s JOIN nguoi_dung u ON u.id = s.nguoi_dung_id
        WHERE s.bac_si_id = :doctor AND s.nguoi_dung_id = :patient AND s.trang_thai = 'DA_NHAN'
        FOR SHARE OF s
        """).param("doctor", doctor).param("patient", patient).query(Patient.class).optional();
  }

  @Override
  public Adherence summary(UUID patient) {
    return db.sql("""
        SELECT count(*) FILTER (WHERE l.trang_thai = 'DA_UONG') AS taken,
               count(*) FILTER (WHERE l.trang_thai = 'BO_LO') AS missed,
               count(*) FILTER (WHERE l.trang_thai = 'CHO') AS pending
        FROM lieu_uong l JOIN lich_uong s ON s.id = l.lich_uong_id
        JOIN dong_don_thuoc dd ON dd.id = s.dong_don_id JOIN don_thuoc d ON d.id = dd.don_thuoc_id
        WHERE d.nguoi_dung_id = :patient AND l.du_kien_luc BETWEEN now() - interval '30 days' AND now()
          AND d.trang_thai NOT IN ('TU_CHOI', 'KHUYEN_DI_KHAM')
        """).param("patient", patient).query(Adherence.class).single();
  }

  @Override
  public void audit(UUID doctor, UUID patient) {
    db.sql("""
        INSERT INTO nhat_ky_truy_cap(nguoi_xem_id, chu_ho_so_id, hanh_dong)
        VALUES (:doctor, :patient, 'XEM_BAO_CAO_TUAN_THU')
        """).param("doctor", doctor).param("patient", patient).update();
  }
}

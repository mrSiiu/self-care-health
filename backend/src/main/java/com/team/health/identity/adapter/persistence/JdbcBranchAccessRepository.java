package com.team.health.identity.adapter.persistence;

import com.team.health.identity.application.BranchAccess.Capability;
import com.team.health.identity.application.BranchAccessRepository;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
class JdbcBranchAccessRepository implements BranchAccessRepository {
  private final JdbcClient db;

  JdbcBranchAccessRepository(JdbcClient db) {
    this.db = db;
  }

  @Override
  public boolean allowed(UUID staff, UUID branch, Capability capability) {
    return db.sql("""
        SELECT 1 FROM quyen_chi_nhanh q JOIN nguoi_dung n ON n.id = q.nhan_vien_id
        WHERE q.nhan_vien_id = :staff AND q.nha_thuoc_id = :branch AND q.quyen = :capability
          AND n.vai_tro = 'DUOC_SI' AND n.da_xac_minh AND NOT n.bi_khoa
        FOR SHARE OF q, n
        """).param("staff", staff).param("branch", branch).param("capability", capability.name())
        .query(Integer.class).optional().isPresent();
  }

  @Override
  public boolean grant(UUID staff, UUID branch, Capability capability) {
    return db.sql("""
        INSERT INTO quyen_chi_nhanh(nhan_vien_id, nha_thuoc_id, quyen)
        SELECT n.id, b.id, :capability FROM nguoi_dung n CROSS JOIN nha_thuoc b
        WHERE n.id = :staff AND b.id = :branch AND n.vai_tro = 'DUOC_SI' AND n.da_xac_minh AND NOT n.bi_khoa
        ON CONFLICT (nhan_vien_id, nha_thuoc_id, quyen) DO UPDATE SET quyen = excluded.quyen
        """).param("staff", staff).param("branch", branch).param("capability", capability.name()).update() == 1;
  }

  @Override
  public void revoke(UUID staff, UUID branch, Capability capability) {
    db.sql("DELETE FROM quyen_chi_nhanh WHERE nhan_vien_id = :staff AND nha_thuoc_id = :branch AND quyen = :capability")
        .param("staff", staff).param("branch", branch).param("capability", capability.name()).update();
  }

  @Override
  public boolean confirmPhone(UUID admin, UUID customer, String phone) {
    return db.sql("""
        INSERT INTO lien_he_da_xac_minh(nguoi_dung_id, dien_thoai, admin_id)
        SELECT id, :phone, :admin FROM nguoi_dung WHERE id = :customer AND vai_tro = 'NGUOI_DUNG'
        ON CONFLICT (nguoi_dung_id) DO UPDATE
        SET dien_thoai = excluded.dien_thoai, admin_id = excluded.admin_id, xac_minh_luc = now()
        """).param("customer", customer).param("phone", phone).param("admin", admin).update() == 1;
  }

  @Override
  public boolean allowAssistance(UUID customer, UUID branch) {
    return db.sql("""
        INSERT INTO dong_y_ho_tro_chi_nhanh(nguoi_dung_id, nha_thuoc_id)
        SELECT :customer, id FROM nha_thuoc WHERE id = :branch
        ON CONFLICT (nguoi_dung_id, nha_thuoc_id) DO UPDATE SET nha_thuoc_id = excluded.nha_thuoc_id
        """).param("customer", customer).param("branch", branch).update() == 1;
  }

  @Override
  public void revokeAssistance(UUID customer, UUID branch) {
    db.sql("DELETE FROM dong_y_ho_tro_chi_nhanh WHERE nguoi_dung_id = :customer AND nha_thuoc_id = :branch")
        .param("customer", customer).param("branch", branch).update();
  }
}

package com.team.health.identity.adapter.persistence;

import static com.team.health.shared.BusinessException.conflict;

import com.team.health.identity.application.Identity.*;
import com.team.health.identity.application.IdentityRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
class JdbcIdentityRepository implements IdentityRepository {
  private final JdbcClient db;

  JdbcIdentityRepository(JdbcClient db) {
    this.db = db;
  }

  @Override
  public Actor register(String email, String passwordHash, String name) {
    try {
      return db.sql("""
      INSERT INTO nguoi_dung(email, mat_khau_bam, ho_ten)
      VALUES (:email, :hash, :name) RETURNING id, vai_tro AS role, da_xac_minh AS verified
      """).param("email", email).param("hash", passwordHash)
      .param("name", name).query(Actor.class).single();
    } catch (DuplicateKeyException e) {
      throw conflict("Email đã được đăng ký.");
    }
  }

  @Override
  public Optional<Account> findAccount(String email) {
    return db.sql("""
      SELECT id, mat_khau_bam AS password_hash, vai_tro AS role, da_xac_minh AS verified
      FROM nguoi_dung WHERE lower(email) = :email AND NOT bi_khoa
      """).param("email", email).query(Account.class).optional();
  }

  @Override
  public boolean saveSession(UUID id, String tokenHash) {
    return db.sql("""
      INSERT INTO refresh_token(nguoi_dung_id, token_hash, het_han_luc)
      SELECT id, :hash, now() + interval '1 hour'
      FROM nguoi_dung WHERE id = :id AND NOT bi_khoa FOR SHARE
      """).param("id", id).param("hash", tokenHash).update() == 1;
  }

  @Override
  public void revokeSession(String tokenHash) {
    db.sql("UPDATE refresh_token SET thu_hoi_luc = now() WHERE token_hash = :hash AND thu_hoi_luc IS NULL")
      .param("hash", tokenHash).update();
  }

  @Override
  public Optional<Actor> findActor(String tokenHash) {
    return db.sql("""
      SELECT n.id, n.vai_tro AS role, n.da_xac_minh AS verified
      FROM refresh_token s JOIN nguoi_dung n ON n.id = s.nguoi_dung_id
      WHERE s.token_hash = :hash AND s.thu_hoi_luc IS NULL AND s.het_han_luc > now() AND NOT n.bi_khoa
      """).param("hash", tokenHash).query(Actor.class).optional();
  }

  @Override
  public List<UserSummary> listUsers(long offset) {
    return db.sql("""
        SELECT id, ho_ten AS name, email, vai_tro AS role, da_xac_minh AS verified, bi_khoa AS locked
        FROM nguoi_dung ORDER BY lower(email), id LIMIT 24 OFFSET :offset
        """).param("offset", offset).query(UserSummary.class).list();
  }

  @Override
  public boolean setLocked(UUID id, boolean locked) {
    return db.sql("UPDATE nguoi_dung SET bi_khoa = :locked WHERE id = :id AND vai_tro <> 'ADMIN'")
        .param("id", id).param("locked", locked).update() == 1;
  }

  @Override
  public void revokeUserSessions(UUID id) {
    db.sql("UPDATE refresh_token SET thu_hoi_luc = now() WHERE nguoi_dung_id = :id AND thu_hoi_luc IS NULL")
        .param("id", id).update();
  }
}

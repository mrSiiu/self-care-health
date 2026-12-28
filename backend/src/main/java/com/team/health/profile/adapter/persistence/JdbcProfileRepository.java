package com.team.health.profile.adapter.persistence;

import com.team.health.profile.application.ProfileRepository;
import com.team.health.profile.application.ProfileService.*;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
class JdbcProfileRepository implements ProfileRepository {
  private static final String FIELDS = """
      ho_ten AS name, email, mui_gio AS zone, di_ung AS allergy_note, benh_nen AS conditions
      """;
  private final JdbcClient db;

  JdbcProfileRepository(JdbcClient db) {
    this.db = db;
  }

  @Override
  public Optional<Profile> find(UUID owner) {
    return db.sql("SELECT " + FIELDS + " FROM nguoi_dung WHERE id = :owner")
        .param("owner", owner).query(Profile.class).optional();
  }

  @Override
  public boolean supportsZone(String zone) {
    return db.sql("SELECT EXISTS (SELECT 1 FROM pg_timezone_names WHERE name = :zone)")
        .param("zone", zone).query(Boolean.class).single();
  }

  @Override
  public Optional<Profile> update(UUID owner, Edit input) {
    return db.sql("""
        UPDATE nguoi_dung SET ho_ten = :name, mui_gio = :zone, di_ung = :allergy, benh_nen = :conditions
        WHERE id = :owner RETURNING
        """ + FIELDS).param("owner", owner).param("name", input.name().strip()).param("zone", input.zone())
        .param("allergy", input.allergyNote()).param("conditions", input.conditions()).query(Profile.class).optional();
  }

  @Override
  public List<Allergy> allergies(UUID owner) {
    return db.sql("""
        SELECT a.hoat_chat_id AS ingredient_id, h.ten AS ingredient, a.ghi_chu AS note
        FROM di_ung_hoat_chat a JOIN hoat_chat h ON h.id = a.hoat_chat_id
        WHERE a.nguoi_dung_id = :owner ORDER BY h.ten, h.id
        """).param("owner", owner).query(Allergy.class).list();
  }

  @Override
  public boolean setAllergy(UUID owner, UUID ingredient, String note) {
    return db.sql("""
        INSERT INTO di_ung_hoat_chat(nguoi_dung_id, hoat_chat_id, ghi_chu)
        SELECT :owner, id, :note FROM hoat_chat WHERE id = :ingredient
        ON CONFLICT (nguoi_dung_id, hoat_chat_id) DO UPDATE SET ghi_chu = excluded.ghi_chu
        """).param("owner", owner).param("ingredient", ingredient).param("note", note).update() == 1;
  }

  @Override
  public void removeAllergy(UUID owner, UUID ingredient) {
    db.sql("DELETE FROM di_ung_hoat_chat WHERE nguoi_dung_id = :owner AND hoat_chat_id = :ingredient")
        .param("owner", owner).param("ingredient", ingredient).update();
  }
}

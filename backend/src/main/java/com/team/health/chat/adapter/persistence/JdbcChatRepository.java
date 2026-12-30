package com.team.health.chat.adapter.persistence;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.team.health.chat.application.ChatRepository;
import com.team.health.chat.application.ChatService.*;
import com.team.health.chat.application.Intake;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
class JdbcChatRepository implements ChatRepository {
  private final JdbcClient db;

  private final ObjectMapper json;

  JdbcChatRepository(JdbcClient db, ObjectMapper json) {
    this.db = db;
    this.json = json;
  }

  @Override
  public Session create(UUID user) {
    return db.sql("""
      INSERT INTO phien_hoi_dap(nguoi_dung_id) VALUES (:user)
      RETURNING id, trang_thai AS status, version, tu_van_id AS consultation_id
      """).param("user", user).query(Session.class).single();
  }

  @Override
  public int saveTurn(UUID user, UUID id, int version, Intake.Turn content) {
    return db.sql("""
      UPDATE phien_hoi_dap SET noi_dung = CAST(:content AS jsonb), version = version + 1
      WHERE id = :id AND nguoi_dung_id = :user AND trang_thai = 'OPEN' AND version = :version
      """).param("content", write(content)).param("id", id).param("user", user)
      .param("version", version).update();
  }

  @Override
  public Session markHandedOff(UUID id, UUID consultation) {
    return db.sql("""
      UPDATE phien_hoi_dap SET trang_thai = 'HANDOFF_REQUESTED', tu_van_id = :consultation, version = version + 1
      WHERE id = :id
      RETURNING id, trang_thai AS status, version, tu_van_id AS consultation_id
      """).param("consultation", consultation).param("id", id).query(Session.class).single();
  }

  @Override
  public Optional<Snapshot> findOwned(UUID user, UUID id, boolean lock) {
    return db.sql("""
      SELECT id, trang_thai AS status, version, tu_van_id AS consultation_id, noi_dung::text AS content
      FROM phien_hoi_dap WHERE id = :id AND nguoi_dung_id = :user
      """ + (lock ? " FOR UPDATE" : ""))
      .param("id", id).param("user", user).query((row, index) -> new Snapshot(row.getObject("id", UUID.class), row.getString("status"),
            row.getInt("version"), row.getObject("consultation_id", UUID.class), read(row.getString("content"))))
        .optional();
  }
  private Intake.Turn read(String payload) {
    if (payload == null) {
      return null;
    }
    try {
      return json.readValue(payload, Intake.Turn.class);
    } catch (JsonProcessingException e) {
      throw new IllegalStateException("Invalid saved intake state", e);
    }
  }

  private String write(Intake.Turn turn) {
    try {
      return json.writeValueAsString(turn);
    } catch (JsonProcessingException e) {
      throw new IllegalStateException("Cannot save intake state", e);
    }
  }
}

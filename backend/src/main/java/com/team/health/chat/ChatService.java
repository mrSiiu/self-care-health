package com.team.health.chat;

import static com.team.health.shared.ApiErrors.*;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.validation.constraints.*;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
class ChatService {
  private final JdbcClient db;
  private final IntakeClient intake;
  private final ObjectMapper json;

  ChatService(JdbcClient db, IntakeClient intake, ObjectMapper json) {
    this.db = db;
    this.intake = intake;
    this.json = json;
  }

  Session create(UUID user) {
    return db.sql("""
        INSERT INTO phien_hoi_dap(nguoi_dung_id) VALUES (:user)
        RETURNING id, trang_thai AS status, version, tu_van_id AS consultation_id
        """).param("user", user).query(Session.class).single();
  }

  Result message(UUID user, UUID id, Message input) {
    var snapshot = load(user, id, false);
    verifyOpen(snapshot, input.version());
    var previous = read(snapshot.content());
    if (input.choiceId() != null && (previous == null ||
        previous.choices().stream().noneMatch(choice -> choice.id().equals(input.choiceId())))) {
      throw badRequest("Lựa chọn không thuộc câu hỏi hiện tại.");
    }
    String message = input.message() == null ? "" : input.message().strip();
    var next = intake.ask(message, input.choiceId(), previous == null ? intake.initialState() : previous.state());
    int changed = db.sql("""
        UPDATE phien_hoi_dap SET noi_dung = CAST(:content AS jsonb), version = version + 1
        WHERE id = :id AND nguoi_dung_id = :user AND trang_thai = 'OPEN' AND version = :version
        """).param("content", write(next)).param("id", id).param("user", user)
        .param("version", input.version()).update();
    if (changed != 1) {
      throw conflict("Phiên hỏi đáp đã thay đổi. Vui lòng tải lại.");
    }
    return new Result(new Session(id, "OPEN", input.version() + 1, null), next);
  }

  Result current(UUID user, UUID id) {
    var snapshot = load(user, id, false);
    return new Result(snapshot.session(), read(snapshot.content()));
  }

  @Transactional
  Session handoff(UUID user, UUID id, Handoff input) {
    var snapshot = load(user, id, true);
    if (!Boolean.TRUE.equals(input.consent())) {
      throw badRequest("Cần đồng ý trước khi chia sẻ nội dung với dược sĩ.");
    }
    if ("HANDOFF_REQUESTED".equals(snapshot.status())) {
      return snapshot.session();
    }
    verifyOpen(snapshot, input.version());
    var last = read(snapshot.content());
    if (last == null || !last.handoffRecommended()) {
      throw conflict("Chưa có lượt hỏi đáp đề xuất chuyển dược sĩ.");
    }
    String summary = last.summary().stream().map(item -> item.label() + " — " + item.value())
        .collect(Collectors.joining("\n"));
    if (summary.isBlank()) {
      summary = "Người dùng yêu cầu dược sĩ hỗ trợ từ phiên hỏi đáp.";
    }
    if (summary.length() > 2000) {
      throw conflict("Tóm tắt vượt giới hạn chia sẻ.");
    }
    UUID consultation = db.sql("INSERT INTO tu_van(nguoi_dung_id) VALUES (:user) RETURNING id")
        .param("user", user).query(UUID.class).single();
    db.sql("""
        INSERT INTO tin_nhan_tu_van(tu_van_id, nguoi_gui_id, noi_dung) VALUES (:id, :user, :summary)
        """).param("id", consultation).param("user", user).param("summary", summary).update();
    return db.sql("""
        UPDATE phien_hoi_dap SET trang_thai = 'HANDOFF_REQUESTED', tu_van_id = :consultation, version = version + 1
        WHERE id = :id
        RETURNING id, trang_thai AS status, version, tu_van_id AS consultation_id
        """).param("consultation", consultation).param("id", id).query(Session.class).single();
  }

  private Snapshot load(UUID user, UUID id, boolean lock) {
    return db.sql("""
        SELECT id, trang_thai AS status, version, tu_van_id AS consultation_id, noi_dung::text AS content
        FROM phien_hoi_dap WHERE id = :id AND nguoi_dung_id = :user
        """ + (lock ? " FOR UPDATE" : ""))
        .param("id", id).param("user", user).query(Snapshot.class).optional().orElseThrow(() -> missing());
  }

  private static void verifyOpen(Snapshot snapshot, int version) {
    if (!"OPEN".equals(snapshot.status()) || snapshot.version() != version) {
      throw conflict("Phiên hỏi đáp đã thay đổi hoặc không còn mở.");
    }
  }

  private IntakeClient.Turn read(String payload) {
    if (payload == null) {
      return null;
    }
    try {
      return json.readValue(payload, IntakeClient.Turn.class);
    } catch (JsonProcessingException e) {
      throw new IllegalStateException("Invalid saved intake state", e);
    }
  }

  private String write(IntakeClient.Turn turn) {
    try {
      return json.writeValueAsString(turn);
    } catch (JsonProcessingException e) {
      throw new IllegalStateException("Cannot save intake state", e);
    }
  }

  record Message(@NotNull @PositiveOrZero Integer version, @Size(max = 1000) String message,
                 @Size(max = 64) String choiceId) {}
  record Handoff(@NotNull @PositiveOrZero Integer version, @NotNull Boolean consent) {}
  record Session(UUID id, String status, int version, UUID consultationId) {}
  record Snapshot(UUID id, String status, int version, UUID consultationId, String content) {
    Session session() {
      return new Session(id, status, version, consultationId);
    }
  }
  record Result(Session session, IntakeClient.Turn turn) {}
}

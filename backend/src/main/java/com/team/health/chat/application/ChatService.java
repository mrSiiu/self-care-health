package com.team.health.chat.application;

import static com.team.health.shared.BusinessException.*;

import com.team.health.consultation.application.ConsultationService;
import jakarta.validation.constraints.*;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ChatService {
  private final ChatRepository repository;
  private final Intake intake;
  private final ConsultationService consultations;

  ChatService(ChatRepository repository, Intake intake, ConsultationService consultations) {
    this.repository = repository;
    this.intake = intake;
    this.consultations = consultations;
  }

  public Session create(UUID user) {
    return repository.create(user);
  }

  public Result message(UUID user, UUID id, Message input) {
    var snapshot = load(user, id, false);
    verifyOpen(snapshot, input.version());
    var previous = snapshot.content();
    if (input.choiceId() != null && (previous == null ||
        previous.choices().stream().noneMatch(choice -> choice.id().equals(input.choiceId())))) {
      throw badRequest("Lựa chọn không thuộc câu hỏi hiện tại.");
    }
    String message = input.message() == null ? "" : input.message().strip();
    var next = intake.ask(message, input.choiceId(), previous == null ? Intake.initialState() : previous.state());
    int changed = repository.saveTurn(user, id, input.version(), next);
    if (changed != 1) {
      throw conflict("Phiên hỏi đáp đã thay đổi. Vui lòng tải lại.");
    }
    return new Result(new Session(id, "OPEN", input.version() + 1, null), next);
  }

  public Result current(UUID user, UUID id) {
    var snapshot = load(user, id, false);
    return new Result(snapshot.session(), snapshot.content());
  }

  @Transactional
  public Session handoff(UUID user, UUID id, Handoff input) {
    var snapshot = load(user, id, true);
    if (!Boolean.TRUE.equals(input.consent())) {
      throw badRequest("Cần đồng ý trước khi chia sẻ nội dung với dược sĩ.");
    }
    if ("HANDOFF_REQUESTED".equals(snapshot.status())) {
      return snapshot.session();
    }
    verifyOpen(snapshot, input.version());
    var last = snapshot.content();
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
    UUID consultation = consultations.openHandoff(user, summary);
    return repository.markHandedOff(id, consultation);
  }

  private Snapshot load(UUID user, UUID id, boolean lock) {
    return repository.findOwned(user, id, lock).orElseThrow(() -> missing());
  }

  private static void verifyOpen(Snapshot snapshot, int version) {
    if (!"OPEN".equals(snapshot.status()) || snapshot.version() != version) {
      throw conflict("Phiên hỏi đáp đã thay đổi hoặc không còn mở.");
    }
  }

  public record Message(@NotNull @PositiveOrZero Integer version, @Size(max = 1000) String message,
                 @Size(max = 64) String choiceId) {}
  public record Handoff(@NotNull @PositiveOrZero Integer version, @NotNull Boolean consent) {}
  public record Session(UUID id, String status, int version, UUID consultationId) {}
  public record Snapshot(UUID id, String status, int version, UUID consultationId, Intake.Turn content) {
    Session session() {
      return new Session(id, status, version, consultationId);
    }
  }
  public record Result(Session session, Intake.Turn turn) {}
}

package com.team.health.prescription.application;

import static com.team.health.shared.BusinessException.*;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.annotation.JsonRawValue;
import com.team.health.prescription.domain.DosageInstruction;
import com.team.health.prescription.domain.LineContent;
import com.team.health.prescription.domain.ReviewPolicy;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.io.InputStream;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.HashSet;
import java.util.List;
import java.util.Objects;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PrescriptionService {
  private final PrescriptionRepository repository;
  public static final int MAX_IMAGE_BYTES = 5 * 1024 * 1024;
  private final PrescriptionImageStore files;

  PrescriptionService(PrescriptionRepository repository, PrescriptionImageStore files) {
    this.repository = repository;
    this.files = files;
  }

  public UUID upload(UUID owner, byte[] data) {
    if (data.length == 0 || data.length > MAX_IMAGE_BYTES) {
      throw badRequest("Ảnh đơn thuốc phải có dung lượng từ 1 byte đến 5 MB.");
    }
    String type;
    String suffix;
    if (hasPrefix(data, 0xff, 0xd8, 0xff)) {
      type = "image/jpeg";
      suffix = ".jpg";
    } else if (hasPrefix(data, 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) {
      type = "image/png";
      suffix = ".png";
    } else {
      throw badRequest("Chỉ nhận ảnh JPEG hoặc PNG.");
    }
    String key = "prescriptions/" + UUID.randomUUID() + suffix;
    files.put(key, type, data);
    try {
      return repository.createDraft(owner, key);
    } catch (RuntimeException error) {
      files.delete(key);
      throw error;
    }
  }

  @Transactional
  public UUID createConsultationDraft(UUID owner, List<ConsultationLine> items) {
    UUID id = repository.createConsultationDraft(owner);
    int position = 0;
    for (var line : items) {
      if (!repository.insertConsultationLine(id, ++position, line)) {
        throw conflict("Phiếu dược sĩ chỉ nhận thuốc không kê đơn có trong danh mục.");
      }
    }
    return id;
  }

  public record ConsultationLine(UUID medicineId, int quantity, String usage) {}

  public View view(UUID id, UUID owner) {
    return view(loadOwned(id, owner, false));
  }

  public List<ListEntry> list(UUID owner, int page) {
    if (page < 0) {
      throw badRequest("Số trang không hợp lệ.");
    }
    return repository.list(owner, page);
  }

  @Transactional
  public void edit(UUID id, UUID owner, Draft draft) {
    var header = loadOwned(id, owner, true);
    requireState(header, draft.version(), "CHO_XAC_NHAN");
    if (!"DON_BAC_SI".equals(header.type())) {
      throw conflict("Phiếu tư vấn chỉ được xác nhận. Dược sĩ chịu trách nhiệm về nội dung phiếu.");
    }
    ReviewPolicy.requireValidDate(draft.prescribedDate());
    var lines = mergeDraft(repository.listLines(header), draft.items());
    repository.clearDraftLines(id);
    int index = 0;
    for (var line : lines) {
      repository.insertDraftLine(id, ++index, line);
    }
    repository.updateDraftDate(id, draft);
  }

  /** Dòng gửi kèm mã giữ độ tin cậy và khung chữ của AI, để dược sĩ vẫn thấy dòng nghi ngờ. */
  private static List<MergedLine> mergeDraft(List<Line> saved, List<DraftLine> items) {
    var current = saved.stream().collect(Collectors.toMap(Line::id, Function.identity()));
    var used = new HashSet<UUID>();
    return items.stream().map(item -> {
      var content = new LineContent(item.name(), item.quantity(),
          new DosageInstruction(item.dosePerTime(), item.timesPerDay(), item.days(), item.usage()));
      if (item.id() == null) {
        return new MergedLine(UUID.randomUUID(), content, null, null, true);
      }
      if (!used.add(item.id())) {
        throw badRequest("Mã dòng thuốc bị lặp.");
      }
      var line = current.get(item.id());
      if (line == null) {
        throw conflict("Dòng thuốc không thuộc đơn này.");
      }
      return new MergedLine(line.id(), content, line.confidence(), line.boundingBox(),
          line.edited() || !content.equals(content(line)));
    }).toList();
  }

  private static LineContent content(Line line) {
    return new LineContent(line.name(), line.requestedQuantity(), instruction(line));
  }

  private static DosageInstruction instruction(Line line) {
    return new DosageInstruction(line.dosePerTime(), line.timesPerDay(), line.days(), line.usage());
  }

  @Transactional
  public void confirm(UUID id, UUID owner, int version) {
    var header = loadOwned(id, owner, true);
    requireState(header, version, "CHO_XAC_NHAN");
    repository.listLines(header).forEach(line -> content(line).requireComplete());
    int count = repository.confirmLines(id);
    if (count == 0) {
      throw conflict("Cần nhập và xác nhận ít nhất một dòng thuốc.");
    }
    repository.submitForReview(id);
  }

  public List<QueueEntry> queue() {
    return repository.queue();
  }

  @Transactional
  public View claim(UUID id, UUID pharmacist) {
    int changed = repository.claim(id, pharmacist);
    if (changed != 1) {
      throw conflict("Đơn đã được xử lý hoặc đang được dược sĩ khác giữ.");
    }
    var header = loadClaimed(id, pharmacist, false);
    audit(pharmacist, header.owner(), "XEM_DON_THUOC");
    return view(header);
  }

  private static boolean hasPrefix(byte[] bytes, int... prefix) {
    if (bytes.length < prefix.length) {
      return false;
    }
    for (int i = 0; i < prefix.length; i++) {
      if (Byte.toUnsignedInt(bytes[i]) != prefix[i]) {
        return false;
      }
    }
    return true;
  }

  public Attachment attachment(UUID id, UUID user, boolean staff) {
    var header = staff ? loadClaimed(id, user, false) : loadOwned(id, user, false);
    if (header.imageKey() == null) {
      throw missing();
    }
    if (staff) {
      audit(user, header.owner(), "XEM_ANH_DON_THUOC");
    }
    return new Attachment(header.imageKey().endsWith(".png"), files.open(header.imageKey()));
  }

  @Transactional
  public void decide(UUID id, UUID pharmacist, Decision decision) {
    Header header = loadForDecision(id, pharmacist, decision.status());
    ReviewPolicy.requireVersion(header.version(), decision.version());
    if (decision.status() == DecisionStatus.DA_DUYET) {
      approveLines(id, header, pharmacist, decision.items());
    } else if (decision.reason() == null || decision.reason().isBlank() ||
        (decision.items() != null && !decision.items().isEmpty())) {
      throw badRequest("Cần lý do và không gửi dòng duyệt khi từ chối hoặc khuyên đi khám.");
    }
    repository.saveDecision(id, pharmacist, decision);
  }

  private Header loadForDecision(UUID id, UUID pharmacist, DecisionStatus status) {
    if (status == DecisionStatus.DA_DUYET) {
      return repository.findClaimed(id, pharmacist, true).orElseThrow(() ->
          repository.isApprovedBy(id, pharmacist)
              ? conflict("Đơn đã duyệt nên không sửa được. Hãy thu hồi nếu duyệt nhầm.") : missing());
    }
    return repository.lockForRejection(id, pharmacist).orElseThrow(() -> missing());
  }

  private void approveLines(UUID id, Header header, UUID pharmacist, List<ReviewLine> items) {
    if (items == null || items.isEmpty() || items.stream().noneMatch(line -> line.quantity() > 0)) {
      throw badRequest("Cần duyệt ít nhất một dòng có số lượng lớn hơn 0.");
    }
    if ("DON_BAC_SI".equals(header.type()) && header.prescribedDate() == null) {
      throw conflict("Đơn bác sĩ cần có ngày kê trước khi duyệt.");
    }
    var current = repository.listLines(header).stream().collect(Collectors.toMap(Line::id, Function.identity()));
    var unmatched = items.stream().filter(item -> item.quantity() > 0 && item.medicineId() == null)
        .map(item -> current.get(item.lineId())).filter(Objects::nonNull).map(line -> '"' + line.name() + '"').distinct().toList();
    if (!unmatched.isEmpty()) {
      throw badRequest("Chưa khớp thuốc cho dòng " + String.join(", ", unmatched)
          + ". Hãy chọn thuốc hoặc đặt số lượng duyệt bằng 0.");
    }
    boolean corrected = false;
    var lines = new HashSet<UUID>();
    for (var item : items) {
      var line = current.get(item.lineId());
      if (line == null) {
        throw conflict("Dòng thuốc không thuộc đơn này.");
      }
      if (!lines.add(item.lineId())) {
        throw badRequest("Dòng \"%s\" bị gửi trùng.".formatted(line.name()));
      }
      int changed = repository.approveLine(id, item);
      if (changed != 1) {
        throw conflict("Dòng \"%s\": thuốc không hợp lệ hoặc số lượng duyệt vượt quá đơn.".formatted(line.name()));
      }
      corrected |= correctInstruction(line, item);
    }
    if (corrected) {
      audit(pharmacist, header.owner(), "SUA_CACH_DUNG_DON_THUOC");
    }
  }

  private boolean correctInstruction(Line line, ReviewLine item) {
    var before = instruction(line);
    var after = before.correctedWith(item.dosePerTime(), item.timesPerDay(), item.days(), item.usage());
    if (after.equals(before)) {
      return false;
    }
    repository.correctInstruction(line.id(), after);
    return true;
  }

  private Header loadOwned(UUID id, UUID owner, boolean lock) {
    return repository.findOwned(id, owner, lock).orElseThrow(() -> missing());
  }

  private Header loadClaimed(UUID id, UUID pharmacist, boolean lock) {
    return repository.findClaimed(id, pharmacist, lock).orElseThrow(() -> missing());
  }

  private View view(Header header) {
    var items = repository.listLines(header);
    return new View(header.id(), header.status(), header.type(), header.prescribedDate(), header.version(),
        header.reason(), header.imageKey() != null, items);
  }

  private void audit(UUID reader, UUID owner, String action) {
    repository.audit(reader, owner, action);
  }

  private static void requireState(Header header, int version, String state) {
    ReviewPolicy.requireState(header.status(), state);
    ReviewPolicy.requireVersion(header.version(), version);
  }

  @Transactional(readOnly = true)
  public List<SafetyFlag> safetyFlags(UUID id, UUID pharmacist, int version, List<UUID> medicines) {
    var header = loadClaimed(id, pharmacist, false);
    ReviewPolicy.requireVersion(header.version(), version);
    return repository.safetyFlags(header.owner(), medicines);
  }

  public record SafetyFlag(UUID ingredientId, String ingredient, boolean allergy, long activeMedicines,
                           long reviewedMedicines) {}

  public record Attachment(boolean png, InputStream stream) {}
  public record Header(UUID id, UUID owner, String type, String status, LocalDate prescribedDate,
                String imageKey, int version, String reason) {}
  public record Line(UUID id, String name, UUID medicineId, Integer requestedQuantity, int approvedQuantity, String usage,
              String dosePerTime, Integer timesPerDay, Integer days, BigDecimal confidence,
              @JsonRawValue String boundingBox, boolean edited) {
    @JsonProperty
    public boolean needsReview() {
      return ReviewPolicy.needsReview(confidence);
    }
  }
  public record View(UUID id, String status, String type, LocalDate prescribedDate, int version,
              String reason, boolean hasImage, List<Line> items) {}
  public record QueueEntry(UUID id, OffsetDateTime createdAt, String type, int version) {}
  public record ListEntry(UUID id, String type, String status, OffsetDateTime createdAt, int version) {}
  public record Draft(@NotNull @PositiveOrZero Integer version, LocalDate prescribedDate,
               @NotEmpty @Size(max = 50) List<@Valid @NotNull DraftLine> items) {}
  public record DraftLine(@NotBlank @Size(max = 255) String name, @NotNull @Positive Integer quantity,
                   @Size(max = 500) String usage, @Size(max = 60) String dosePerTime,
                   @Min(1) @Max(24) Integer timesPerDay, @Min(1) @Max(365) Integer days, UUID id) {}
  public record MergedLine(UUID id, LineContent content, BigDecimal confidence, String boundingBox, boolean edited) {}
  public record ReviewLine(@NotNull UUID lineId, UUID medicineId, @NotNull @PositiveOrZero Integer quantity,
                    @Size(max = 60) String dosePerTime, @Min(1) @Max(24) Integer timesPerDay,
                    @Min(1) @Max(365) Integer days, @Size(max = 500) String usage) {}
  public enum DecisionStatus { DA_DUYET, TU_CHOI, KHUYEN_DI_KHAM }
  public record Decision(@NotNull @PositiveOrZero Integer version, @NotNull DecisionStatus status,
                  @Size(max = 500) String reason, @Size(max = 50) List<@Valid @NotNull ReviewLine> items) {}
}

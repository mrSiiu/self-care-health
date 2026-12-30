package com.team.health.consultation.application;

import static com.team.health.shared.BusinessException.*;

import com.team.health.prescription.application.PrescriptionService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.time.OffsetDateTime;
import java.util.HashSet;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ConsultationService {
  private final ConsultationRepository repository;

  private final PrescriptionService prescriptions;

  ConsultationService(ConsultationRepository repository, PrescriptionService prescriptions) {
    this.repository = repository;
    this.prescriptions = prescriptions;
  }

  @Transactional
  public UUID openHandoff(UUID user, String summary) {
    UUID id = repository.openConsultation(user);
    repository.saveSummary(id, user, summary);
    return id;
  }

  public List<Consultation> queue(UUID staff) {
    return repository.queue(staff);
  }

  @Transactional
  public View claim(UUID staff, UUID id) {
    int updated = repository.claim(staff, id);
    var consultation = assigned(staff, id, false);
    if (updated != 1 && !"DANG_TU_VAN".equals(consultation.status())) {
      throw conflict("Phiên tư vấn không còn mở.");
    }
    repository.audit(staff, id);
    var messages = repository.messages(id);
    return new View(consultation, messages);
  }

  @Transactional
  public Issued issue(UUID staff, UUID id, Draft draft) {
    var consultation = assigned(staff, id, true);
    if (consultation.prescriptionId() != null) {
      throw conflict("Phiên tư vấn đã có phiếu.");
    }
    var medicines = new HashSet<UUID>();
    for (var line : draft.items()) {
      if (!medicines.add(line.medicineId())) {
        throw badRequest("Không gửi trùng thuốc trong cùng một phiếu.");
      }
    }
    UUID prescription = prescriptions.createConsultationDraft(repository.owner(id), draft.items().stream()
        .map(line -> new PrescriptionService.ConsultationLine(line.medicineId(), line.quantity(), line.usage()))
        .toList());
    repository.linkPrescription(id, prescription);
    return new Issued(prescription);
  }

  private Consultation assigned(UUID staff, UUID id, boolean lock) {
    return repository.findAssigned(staff, id, lock).orElseThrow(() -> missing());
  }


  public List<Consultation> listOwned(UUID patient, int page) {
    if (page < 0) {
      throw badRequest("Số trang không hợp lệ.");
    }
    return repository.listOwned(patient, (long) page * 24);
  }

  @Transactional
  public View open(UUID patient, String question) {
    UUID id = openHandoff(patient, question.strip());
    return viewForPatient(patient, id);
  }

  public View viewForPatient(UUID patient, UUID id) {
    var consultation = repository.findForPatient(patient, id, false).orElseThrow(() -> missing());
    return new View(consultation, repository.messages(id));
  }

  @Transactional
  public View viewForPharmacist(UUID pharmacist, UUID id) {
    var consultation = repository.findForPharmacist(pharmacist, id).orElseThrow(() -> missing());
    repository.audit(pharmacist, id);
    return new View(consultation, repository.messages(id));
  }

  @Transactional
  public Message sendAsPatient(UUID patient, UUID id, String content) {
    var consultation = repository.findForPatient(patient, id, true).orElseThrow(() -> missing());
    if ("DA_DONG".equals(consultation.status())) {
      throw conflict("Phiên tư vấn đã đóng.");
    }
    return repository.insertMessage(id, patient, content.strip());
  }

  @Transactional
  public Message sendAsPharmacist(UUID staff, UUID id, String content) {
    assigned(staff, id, true);
    return repository.insertMessage(id, staff, content.strip());
  }

  public void close(UUID staff, UUID id) {
    if (!repository.close(id, staff)) {
      throw missing();
    }
  }

  public record Consultation(UUID id, String status, UUID prescriptionId, OffsetDateTime createdAt) {}
  public record Message(String content, OffsetDateTime createdAt, String senderRole) {}
  public record View(Consultation consultation, List<Message> messages) {}
  public record Draft(@NotEmpty @Size(max = 50) List<@NotNull @Valid DraftLine> items) {}
  public record DraftLine(@NotNull UUID medicineId, @NotNull @Positive Integer quantity, @Size(max = 500) String usage) {}
  public record Issued(UUID id) {}
}

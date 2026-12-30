package com.team.health.prescription.application;

import com.team.health.prescription.application.PrescriptionService.*;
import com.team.health.prescription.domain.DosageInstruction;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface PrescriptionRepository {
  UUID createConsultationDraft(UUID owner);

  boolean insertConsultationLine(UUID prescription, int position, ConsultationLine line);

  UUID createDraft(UUID owner, String key);

  List<ListEntry> list(UUID owner, int page);

  void clearDraftLines(UUID id);

  void insertDraftLine(UUID id, int index, MergedLine line);

  boolean hasReading(UUID id);

  void insertReadLine(UUID id, int index, PrescriptionReader.ReadLine line);

  void saveReading(UUID id, PrescriptionReader.Reading reading);

  void updateDraftDate(UUID id, Draft draft);

  int confirmLines(UUID id);

  void submitForReview(UUID id);

  List<QueueEntry> queue();

  int claim(UUID id, UUID pharmacist);

  void saveDecision(UUID id, UUID pharmacist, Decision decision);

  Optional<Header> lockForRejection(UUID id, UUID pharmacist);

  int approveLine(UUID id, ReviewLine item);

  void correctInstruction(UUID line, DosageInstruction instruction);

  boolean isApprovedBy(UUID id, UUID pharmacist);

  Optional<Header> findOwned(UUID id, UUID owner, boolean lock);

  Optional<Header> findClaimed(UUID id, UUID pharmacist, boolean lock);

  List<Line> listLines(Header header);

  void audit(UUID reader, UUID owner, String action);

  List<SafetyFlag> safetyFlags(UUID owner, List<UUID> medicines);
}

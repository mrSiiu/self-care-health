package com.team.health.consultation.application;

import com.team.health.consultation.application.ConsultationService.*;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ConsultationRepository {
  List<Consultation> queue(UUID staff);

  int claim(UUID staff, UUID id);

  void audit(UUID staff, UUID id);

  List<Message> messages(UUID id);

  UUID owner(UUID id);

  void linkPrescription(UUID id, UUID prescription);

  Optional<Consultation> findAssigned(UUID staff, UUID id, boolean lock);

  UUID openConsultation(UUID user);

  void saveSummary(UUID consultation, UUID user, String summary);

  List<Consultation> listOwned(UUID patient, long offset);

  Optional<Consultation> findForPatient(UUID patient, UUID id, boolean lock);

  Optional<Consultation> findForPharmacist(UUID pharmacist, UUID id);

  Message insertMessage(UUID id, UUID sender, String content);

  boolean close(UUID id, UUID pharmacist);
}

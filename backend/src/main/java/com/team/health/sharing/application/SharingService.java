package com.team.health.sharing.application;

import static com.team.health.shared.BusinessException.*;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class SharingService {
  private final SharingRepository sharing;

  SharingService(SharingRepository sharing) {
    this.sharing = sharing;
  }

  public List<Share> list(UUID patient) {
    return sharing.list(patient);
  }

  @Transactional
  public Share invite(UUID patient, UUID doctor) {
    if (patient.equals(doctor) || !sharing.doctorAvailable(doctor)) {
      throw missing();
    }
    return sharing.invite(patient, doctor);
  }

  public void revoke(UUID patient, UUID doctor) {
    if (!sharing.revoke(patient, doctor)) {
      throw missing();
    }
  }

  public void accept(UUID doctor, UUID patient) {
    if (!sharing.accept(doctor, patient)) {
      throw missing();
    }
  }

  public List<Patient> patients(UUID doctor) {
    return sharing.patients(doctor);
  }

  @Transactional
  public Report report(UUID doctor, UUID patient) {
    var subject = sharing.lockAccepted(doctor, patient).orElseThrow(() -> missing());
    var summary = sharing.summary(patient);
    sharing.audit(doctor, patient);
    return new Report(subject, summary);
  }

  public record Share(UUID doctorId, String name, String status, OffsetDateTime consentedAt, OffsetDateTime revokedAt) {}
  public record Patient(UUID id, String name) {}
  public record Adherence(long taken, long missed, long pending) {}
  public record Report(Patient patient, Adherence past30Days) {}
}

package com.team.health.sharing.application;

import com.team.health.sharing.application.SharingService.*;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface SharingRepository {
  List<Share> list(UUID patient);
  boolean doctorAvailable(UUID doctor);
  Share invite(UUID patient, UUID doctor);
  boolean revoke(UUID patient, UUID doctor);
  boolean accept(UUID doctor, UUID patient);
  List<Patient> patients(UUID doctor);
  Optional<Patient> lockAccepted(UUID doctor, UUID patient);
  Adherence summary(UUID patient);
  void audit(UUID doctor, UUID patient);
}

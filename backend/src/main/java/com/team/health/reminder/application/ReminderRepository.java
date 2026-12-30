package com.team.health.reminder.application;

import com.team.health.reminder.application.ReminderService.*;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ReminderRepository {
  Optional<Prescription> lockOwnedPrescription(UUID prescription, UUID owner);
  Optional<PrescriptionLine> findLine(UUID prescription, UUID line);
  Optional<SavedSchedule> findSchedule(UUID line);
  UUID addSchedule(Schedule input, String zone);
  void addDoses(UUID schedule, List<OffsetDateTime> doses);
  List<Dose> list(UUID owner, LocalDate from, LocalDate to);
  Optional<Dose> markTaken(UUID owner, UUID dose);
}

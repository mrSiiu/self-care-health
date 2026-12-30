package com.team.health.reminder.application;

import static com.team.health.shared.BusinessException.*;

import com.team.health.reminder.domain.SchedulePolicy;
import jakarta.validation.constraints.*;
import java.time.*;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ReminderService {
  private final ReminderRepository reminders;

  ReminderService(ReminderRepository reminders) {
    this.reminders = reminders;
  }

  @Transactional
  public UUID schedule(UUID owner, UUID prescriptionId, Schedule input) {
    var prescription = reminders.lockOwnedPrescription(prescriptionId, owner).orElseThrow(() -> missing());
    SchedulePolicy.requireApprovedPrescription(prescription.status());
    var line = reminders.findLine(prescriptionId, input.lineId())
        .orElseThrow(() -> conflict("Dòng thuốc không thuộc đơn này."));
    SchedulePolicy.requireApprovedLine(line.confirmed(), line.approvedQuantity());

    var zone = ZoneId.of(prescription.zone());
    var times = input.times().stream().distinct().sorted().toList();
    if (times.size() != input.times().size() ||
        times.stream().anyMatch(time -> time.getSecond() != 0 || time.getNano() != 0)) {
      throw badRequest("Giờ uống phải khác nhau và có độ chính xác đến phút.");
    }
    var saved = reminders.findSchedule(input.lineId());
    if (saved.isPresent()) {
      var existing = saved.get();
      if (existing.start().equals(input.start()) && existing.days() == input.days()
          && existing.zone().equals(prescription.zone()) && existing.times().equals(times)) {
        return existing.id();
      }
      throw conflict("Dòng đơn thuốc đã có lịch uống.");
    }

    var today = LocalDate.now(zone);
    if (input.start().isBefore(today) || input.start().isAfter(today.plusYears(1))) {
      throw badRequest("Ngày bắt đầu phải nằm trong vòng một năm kể từ hôm nay.");
    }

    List<OffsetDateTime> doses = new ArrayList<>();
    for (int day = 0; day < input.days(); day++) {
      var date = input.start().plusDays(day);
      for (var time : times) {
        var local = date.atTime(time);
        var offsets = zone.getRules().getValidOffsets(local);
        if (offsets.isEmpty()) {
          throw badRequest("Có giờ uống không tồn tại trong ngày chuyển múi giờ. Vui lòng chọn giờ khác.");
        }
        doses.add(local.atOffset(offsets.getFirst()));
      }
    }
    UUID id = reminders.addSchedule(new Schedule(input.lineId(), input.start(), input.days(), times), zone.getId());
    reminders.addDoses(id, doses);
    return id;
  }

  public List<Dose> list(UUID owner, LocalDate from, LocalDate to) {
    if (to.isBefore(from) || to.isAfter(from.plusDays(92))) {
      throw badRequest("Khoảng xem lịch phải hợp lệ và dài tối đa 93 ngày.");
    }
    return reminders.list(owner, from, to);
  }

  public Dose markTaken(UUID owner, UUID id) {
    return reminders.markTaken(owner, id).orElseThrow(() -> missing());
  }

  public record Schedule(@NotNull UUID lineId, @NotNull LocalDate start, @NotNull @Min(1) @Max(90) Integer days,
                  @NotEmpty @Size(max = 6) List<@NotNull LocalTime> times) {}
  public record Prescription(String status, String zone) {}
  public record PrescriptionLine(boolean confirmed, int approvedQuantity) {}
  public record SavedSchedule(UUID id, LocalDate start, int days, String zone, List<LocalTime> times) {}
  public record Dose(UUID id, UUID scheduleId, UUID lineId, String medicine, OffsetDateTime dueAt, String status,
              OffsetDateTime takenAt, String dosePerTime, String usage) {}
}

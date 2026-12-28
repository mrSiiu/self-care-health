package com.team.health.reminder.adapter.web;

import com.team.health.identity.application.Identity;
import com.team.health.reminder.application.ReminderService;
import jakarta.validation.Valid;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/me")
class ReminderController {
  private final Identity identity;
  private final ReminderService reminders;

  ReminderController(Identity identity, ReminderService reminders) {
    this.identity = identity;
    this.reminders = reminders;
  }

  @PostMapping("/prescriptions/{id}/schedule")
  ScheduleId schedule(@RequestHeader(value = "Authorization", required = false) String auth,
                      @PathVariable UUID id, @Valid @RequestBody ReminderService.Schedule input) {
    return new ScheduleId(reminders.schedule(owner(auth), id, input));
  }

  @GetMapping("/doses")
  List<ReminderService.Dose> list(@RequestHeader(value = "Authorization", required = false) String auth,
                                 @RequestParam LocalDate from, @RequestParam LocalDate to) {
    return reminders.list(owner(auth), from, to);
  }

  @PostMapping("/doses/{id}/taken")
  ReminderService.Dose taken(@RequestHeader(value = "Authorization", required = false) String auth,
                             @PathVariable UUID id) {
    return reminders.markTaken(owner(auth), id);
  }

  private UUID owner(String auth) {
    return identity.require(auth, "NGUOI_DUNG").id();
  }

  record ScheduleId(UUID id) {}
}

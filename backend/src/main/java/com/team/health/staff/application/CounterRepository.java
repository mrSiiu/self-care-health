package com.team.health.staff.application;

import com.team.health.staff.application.CounterService.*;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface CounterRepository {
  Optional<Customer> findByPhone(UUID branch, String phone);
  boolean lockConsent(UUID branch, UUID customer);
  List<PastOrder> pastOrders(UUID branch, UUID customer);
  void audit(UUID staff, UUID customer);
  Optional<Sale> lockSale(UUID branch, UUID order);
  Optional<Receipt> findReceipt(UUID order);
  Receipt record(UUID staff, UUID branch, UUID order, Payment input);
  ShiftTotals shiftTotals(UUID branch, OffsetDateTime from, OffsetDateTime to);
  List<ShiftEntry> shiftEntries(UUID branch, OffsetDateTime from, OffsetDateTime to, long offset);
}

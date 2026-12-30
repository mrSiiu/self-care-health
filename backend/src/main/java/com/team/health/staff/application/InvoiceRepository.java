package com.team.health.staff.application;

import com.team.health.staff.application.InvoiceService.*;
import java.util.Optional;
import java.util.UUID;

public interface InvoiceRepository {
  void enqueue(UUID staff, UUID branch, UUID order);
  Optional<Invoice> find(UUID branch, UUID order);
  Optional<Claim> claim(UUID branch, UUID order, UUID attempt);
  void issued(Claim claim, InvoiceProvider.Issued result);
  void retry(Claim claim);
  Optional<byte[]> printable(UUID branch, UUID order);
}

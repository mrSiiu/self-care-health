package com.team.health.staff.application;

import java.util.UUID;

public interface InvoiceProvider {
  boolean configured();
  Issued issue(UUID invoiceId, String snapshot);

  record Issued(String number, byte[] pdf) {}
}

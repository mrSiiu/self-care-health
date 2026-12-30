package com.team.health.inventory.application;

import com.team.health.inventory.application.TransferService.*;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface TransferRepository {
  Optional<Transfer> byKey(UUID staff, UUID key);
  Optional<Transfer> find(UUID branch, UUID id, boolean lock);
  List<Transfer> list(UUID branch, long offset);
  Optional<Transfer> create(UUID staff, UUID branch, UUID key, Draft input);
  boolean debit(Transfer transfer);
  boolean credit(Transfer transfer);
  void dispatched(UUID id, UUID staff);
  void received(UUID id, UUID staff);
  void cancelled(UUID id);
}

package com.team.health.inventory.application;

import com.team.health.inventory.application.InventoryService.*;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface InventoryRepository {
  long available(UUID branch, UUID medicine);
  List<Lot> lockAvailableLots(UUID branch, UUID medicine);
  void decreaseStock(Lot lot, int quantity);
  void recordAllocation(UUID order, UUID line, Lot lot, int quantity);
  void lockAllocatedLots(UUID order);
  void returnAllocatedStock(UUID order);
  Optional<UUID> createLot(NewLot input);
  boolean adjustLot(UUID id, QuantityChange input);
  boolean lotExists(UUID id);
}

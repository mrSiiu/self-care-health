package com.team.health.inventory.application;

import static com.team.health.shared.BusinessException.*;

import jakarta.validation.constraints.*;
import java.time.LocalDate;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

@Service
public class InventoryService {
  private final InventoryRepository inventory;

  InventoryService(InventoryRepository inventory) {
    this.inventory = inventory;
  }

  @Transactional(propagation = Propagation.MANDATORY)
  public void reserve(UUID order, UUID branch, UUID line, UUID medicine, int quantity) {
    int remaining = quantity;
    for (var lot : inventory.lockAvailableLots(branch, medicine)) {
      int picked = Math.min(remaining, lot.quantity());
      inventory.decreaseStock(lot, picked);
      inventory.recordAllocation(order, line, lot, picked);
      remaining -= picked;
      if (remaining == 0) {
        return;
      }
    }
    throw conflict("Nhà thuốc đã hết số lượng có thể đặt cho mặt hàng này.");
  }

  public long available(UUID branch, UUID medicine) {
    return inventory.available(branch, medicine);
  }

  @Transactional(propagation = Propagation.MANDATORY)
  public void release(UUID order) {
    // Use the same medicine and expiry order as reservations when locking the returned lots.
    inventory.lockAllocatedLots(order);
    inventory.returnAllocatedStock(order);
  }

  public UUID createLot(NewLot input) {
    return inventory.createLot(input).orElseThrow(() -> missing());
  }

  public void adjustLot(UUID id, QuantityChange input) {
    if (!inventory.adjustLot(id, input)) {
      if (!inventory.lotExists(id)) {
        throw missing();
      }
      throw conflict("Tồn kho đã thay đổi. Vui lòng tải lại số lượng.");
    }
  }

  public record Lot(UUID id, int quantity) {}
  public record NewLot(@NotNull UUID branchId, @NotNull UUID medicineId, @NotBlank @Size(max = 40) String lot,
                       @NotNull LocalDate expiresOn, @NotNull @PositiveOrZero Integer quantity) {}
  public record QuantityChange(@NotNull @PositiveOrZero Integer expected, @NotNull @PositiveOrZero Integer quantity) {}
}

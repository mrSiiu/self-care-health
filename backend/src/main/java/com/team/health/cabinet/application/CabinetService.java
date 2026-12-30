package com.team.health.cabinet.application;

import static com.team.health.shared.BusinessException.*;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CabinetService {
  private final CabinetRepository cabinet;

  CabinetService(CabinetRepository cabinet) {
    this.cabinet = cabinet;
  }

  @Transactional(readOnly = true, isolation = org.springframework.transaction.annotation.Isolation.REPEATABLE_READ)
  public Snapshot get(UUID owner) {
    return new Snapshot(cabinet.list(owner), cabinet.overlaps(owner));
  }

  public UUID add(UUID owner, NewEntry input) {
    return cabinet.add(owner, input).orElseThrow(() -> missing());
  }

  public void update(UUID owner, UUID id, Edit input) {
    if (!cabinet.update(owner, id, input)) {
      throw missing();
    }
  }

  public void remove(UUID owner, UUID id) {
    if (!cabinet.remove(owner, id)) {
      throw missing();
    }
  }

  public enum Status { DANG_DUNG, DU_TRU, DA_HET }
  public record NewEntry(@NotNull UUID medicineId, @NotNull @PositiveOrZero @Digits(integer = 6, fraction = 2)
                  BigDecimal remaining, LocalDate expiresOn, @NotNull Status status) {}
  public record Edit(@NotNull @PositiveOrZero @Digits(integer = 6, fraction = 2) BigDecimal remaining,
              LocalDate expiresOn, @NotNull Status status) {}
  public record Entry(UUID id, UUID medicineId, String name, BigDecimal remaining, LocalDate expiresOn, Status status) {}
  public record Overlap(UUID ingredientId, String ingredient, long medicines) {}
  public record Snapshot(List<Entry> items, List<Overlap> overlaps) {}
}

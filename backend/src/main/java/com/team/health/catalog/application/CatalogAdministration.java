package com.team.health.catalog.application;

import static com.team.health.shared.BusinessException.*;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.util.UUID;
import org.springframework.stereotype.Service;

@Service
public class CatalogAdministration {
  private final CatalogWriteRepository catalog;

  CatalogAdministration(CatalogWriteRepository catalog) {
    this.catalog = catalog;
  }

  public UUID createMedicine(MedicineInput input) {
    return catalog.createMedicine(input);
  }

  public void editMedicine(UUID id, MedicineInput input) {
    if (!catalog.editMedicine(id, input)) {
      throw missing();
    }
  }

  public void setUnit(UUID id, String code, UnitInput input) {
    if (!catalog.setUnit(id, code, input)) {
      throw missing();
    }
  }

  public record UnitInput(@NotBlank @Size(max = 60) String name, @NotNull @Positive Integer factor,
                          @NotNull @PositiveOrZero @Digits(integer = 12, fraction = 0) BigDecimal price) {}

  public record MedicineInput(@NotBlank @Size(max = 200) String name,
                              @NotBlank @Size(max = 220) @Pattern(regexp = "[a-z0-9]+(?:-[a-z0-9]+)*") String slug,
                              @Size(max = 30) String registrationNumber, @Size(max = 60) String dosageForm,
                              @Size(max = 100) String packageSize, @NotNull Boolean prescription,
                              @PositiveOrZero @Digits(integer = 12, fraction = 0) BigDecimal price) {}
}

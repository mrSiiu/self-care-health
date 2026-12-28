package com.team.health.catalog.application;

import com.team.health.catalog.application.CatalogAdministration.*;
import java.util.UUID;

public interface CatalogWriteRepository {
  UUID createMedicine(MedicineInput input);
  boolean editMedicine(UUID id, MedicineInput input);
  boolean setUnit(UUID medicine, String code, UnitInput input);
}

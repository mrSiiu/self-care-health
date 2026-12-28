package com.team.health.catalog.adapter.web;

import com.team.health.catalog.application.CatalogAdministration.*;
import com.team.health.catalog.application.CatalogAdministration;
import com.team.health.identity.application.Identity;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Pattern;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/admin")
class CatalogAdminController {
  private static final String AUTH = "Authorization";
  private final CatalogAdministration catalog;
  private final Identity identity;

  CatalogAdminController(CatalogAdministration catalog, Identity identity) {
    this.catalog = catalog;
    this.identity = identity;
  }

  @PostMapping("/medicines")
  @ResponseStatus(HttpStatus.CREATED)
  Created createMedicine(@RequestHeader(value = AUTH, required = false) String auth,
                         @Valid @RequestBody MedicineInput input) {
    identity.require(auth, "ADMIN");
    return new Created(catalog.createMedicine(input));
  }

  @PutMapping("/medicines/{id}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void editMedicine(@RequestHeader(value = AUTH, required = false) String auth,
                    @PathVariable UUID id, @Valid @RequestBody MedicineInput input) {
    identity.require(auth, "ADMIN");
    catalog.editMedicine(id, input);
  }

  @PutMapping("/medicines/{id}/units/{code}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void setUnit(@RequestHeader(value = AUTH, required = false) String auth, @PathVariable UUID id,
               @PathVariable @Pattern(regexp = "[A-Z][A-Z0-9_]{0,19}") String code,
               @Valid @RequestBody UnitInput input) {
    identity.require(auth, "ADMIN");
    catalog.setUnit(id, code, input);
  }

  record Created(UUID id) {}
}

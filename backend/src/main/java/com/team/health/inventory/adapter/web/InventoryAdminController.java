package com.team.health.inventory.adapter.web;

import com.team.health.identity.application.Identity;
import com.team.health.inventory.application.InventoryService;
import com.team.health.inventory.application.InventoryService.*;
import jakarta.validation.Valid;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/admin")
class InventoryAdminController {
  private static final String AUTH = "Authorization";
  private final InventoryService inventory;
  private final Identity identity;

  InventoryAdminController(InventoryService inventory, Identity identity) {
    this.inventory = inventory;
    this.identity = identity;
  }

  @PostMapping("/inventory")
  @ResponseStatus(HttpStatus.CREATED)
  Created createLot(@RequestHeader(value = AUTH, required = false) String auth, @Valid @RequestBody NewLot input) {
    identity.require(auth, "ADMIN");
    return new Created(inventory.createLot(input));
  }

  @PutMapping("/inventory/{id}/quantity")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void adjustLot(@RequestHeader(value = AUTH, required = false) String auth,
                 @PathVariable UUID id, @Valid @RequestBody QuantityChange input) {
    identity.require(auth, "ADMIN");
    inventory.adjustLot(id, input);
  }

  record Created(UUID id) {}
}

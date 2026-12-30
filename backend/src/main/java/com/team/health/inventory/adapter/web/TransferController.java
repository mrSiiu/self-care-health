package com.team.health.inventory.adapter.web;

import com.team.health.identity.application.Identity;
import com.team.health.inventory.application.TransferService;
import com.team.health.inventory.application.TransferService.*;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/pharmacist/branches/{branch}/transfers")
class TransferController {
  private static final String AUTH = "Authorization";
  private final Identity identity;
  private final TransferService transfers;

  TransferController(Identity identity, TransferService transfers) {
    this.identity = identity;
    this.transfers = transfers;
  }

  @PostMapping
  Transfer create(@RequestHeader(value = AUTH, required = false) String auth, @PathVariable UUID branch,
                  @RequestHeader("Idempotency-Key") UUID key, @Valid @RequestBody Draft draft) {
    return transfers.create(identity.require(auth, "DUOC_SI").id(), branch, key, draft);
  }

  @GetMapping
  List<Transfer> list(@RequestHeader(value = AUTH, required = false) String auth, @PathVariable UUID branch,
                      @RequestParam(defaultValue = "0") int page) {
    return transfers.list(identity.require(auth, "DUOC_SI").id(), branch, page);
  }

  @PutMapping("/{id}/status")
  Transfer transition(@RequestHeader(value = AUTH, required = false) String auth, @PathVariable UUID branch,
                      @PathVariable UUID id, @Valid @RequestBody Transition input) {
    return transfers.transition(identity.require(auth, "DUOC_SI").id(), branch, id, input);
  }
}

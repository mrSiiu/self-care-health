package com.team.health.cabinet.adapter.web;

import com.team.health.cabinet.application.CabinetService;
import com.team.health.identity.application.Identity;
import jakarta.validation.Valid;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/me/cabinet")
class CabinetController {
  private final Identity identity;
  private final CabinetService cabinet;

  CabinetController(Identity identity, CabinetService cabinet) {
    this.identity = identity;
    this.cabinet = cabinet;
  }

  @GetMapping
  CabinetService.Snapshot list(@RequestHeader(value = "Authorization", required = false) String auth) {
    return cabinet.get(owner(auth));
  }

  @PostMapping
  @ResponseStatus(HttpStatus.CREATED)
  EntryId add(@RequestHeader(value = "Authorization", required = false) String auth,
              @Valid @RequestBody CabinetService.NewEntry input) {
    return new EntryId(cabinet.add(owner(auth), input));
  }

  @PutMapping("/{id}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void edit(@RequestHeader(value = "Authorization", required = false) String auth,
            @PathVariable UUID id, @Valid @RequestBody CabinetService.Edit input) {
    cabinet.update(owner(auth), id, input);
  }

  @DeleteMapping("/{id}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void remove(@RequestHeader(value = "Authorization", required = false) String auth, @PathVariable UUID id) {
    cabinet.remove(owner(auth), id);
  }

  private UUID owner(String auth) {
    return identity.require(auth, "NGUOI_DUNG").id();
  }

  record EntryId(UUID id) {}
}

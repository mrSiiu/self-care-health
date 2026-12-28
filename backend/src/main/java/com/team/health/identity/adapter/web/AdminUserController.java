package com.team.health.identity.adapter.web;

import com.team.health.identity.application.Identity;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/admin/users")
class AdminUserController {
  private static final String AUTH = "Authorization";
  private final Identity identity;

  AdminUserController(Identity identity) {
    this.identity = identity;
  }

  @GetMapping
  List<Identity.UserSummary> list(@RequestHeader(value = AUTH, required = false) String auth,
                                 @RequestParam(defaultValue = "0") int page) {
    identity.require(auth, "ADMIN");
    return identity.listUsers(page);
  }

  @PutMapping("/{id}/lock")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void lock(@RequestHeader(value = AUTH, required = false) String auth,
            @PathVariable UUID id, @Valid @RequestBody Lock input) {
    identity.require(auth, "ADMIN");
    identity.setLocked(id, input.locked());
  }

  record Lock(@NotNull Boolean locked) {}
}

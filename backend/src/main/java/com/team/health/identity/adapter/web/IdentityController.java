package com.team.health.identity.adapter.web;

import com.team.health.identity.application.Identity;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/auth")
class IdentityController {
  private final Identity identity;

  IdentityController(Identity identity) {
    this.identity = identity;
  }

  @PostMapping("/register")
  @ResponseStatus(HttpStatus.CREATED)
  Identity.Actor register(@RequestBody @Valid Identity.Registration input) {
    return identity.register(input);
  }

  @PostMapping("/login")
  Identity.Session login(@RequestBody @Valid Identity.Credentials input) {
    return identity.login(input);
  }

  @PostMapping("/logout")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void logout(@RequestHeader(value = "Authorization", required = false) String authorization) {
    identity.logout(authorization);
  }
}

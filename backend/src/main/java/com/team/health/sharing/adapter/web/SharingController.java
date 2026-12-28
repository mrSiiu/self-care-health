package com.team.health.sharing.adapter.web;

import com.team.health.identity.application.Identity;
import com.team.health.sharing.application.SharingService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1")
class SharingController {
  private static final String AUTH = "Authorization";
  private final Identity identity;
  private final SharingService sharing;

  SharingController(Identity identity, SharingService sharing) {
    this.identity = identity;
    this.sharing = sharing;
  }

  @GetMapping("/me/shares")
  List<SharingService.Share> list(@RequestHeader(value = AUTH, required = false) String auth) {
    return sharing.list(identity.require(auth, "NGUOI_DUNG").id());
  }

  @PostMapping("/me/shares")
  SharingService.Share invite(@RequestHeader(value = AUTH, required = false) String auth,
                             @Valid @RequestBody Invitation input) {
    return sharing.invite(identity.require(auth, "NGUOI_DUNG").id(), input.doctorId());
  }

  @DeleteMapping("/me/shares/{doctor}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void revoke(@RequestHeader(value = AUTH, required = false) String auth, @PathVariable UUID doctor) {
    sharing.revoke(identity.require(auth, "NGUOI_DUNG").id(), doctor);
  }

  @PostMapping("/doctor/shares/{patient}/accept")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void accept(@RequestHeader(value = AUTH, required = false) String auth, @PathVariable UUID patient) {
    sharing.accept(doctor(auth), patient);
  }

  @GetMapping("/doctor/patients")
  List<SharingService.Patient> patients(@RequestHeader(value = AUTH, required = false) String auth) {
    return sharing.patients(doctor(auth));
  }

  @GetMapping("/doctor/patients/{patient}/report")
  SharingService.Report report(@RequestHeader(value = AUTH, required = false) String auth,
                               @PathVariable UUID patient) {
    return sharing.report(doctor(auth), patient);
  }

  private UUID doctor(String auth) {
    return identity.require(auth, "BAC_SI").id();
  }

  record Invitation(@NotNull UUID doctorId) {}
}

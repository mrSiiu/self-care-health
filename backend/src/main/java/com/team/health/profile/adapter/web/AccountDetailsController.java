package com.team.health.profile.adapter.web;

import com.team.health.identity.application.Identity;
import com.team.health.profile.application.AccountDetails;
import com.team.health.profile.application.AccountDetails.*;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/me")
class AccountDetailsController {
  private static final String AUTH = "Authorization";
  private final Identity identity;
  private final AccountDetails details;

  AccountDetailsController(Identity identity, AccountDetails details) {
    this.identity = identity;
    this.details = details;
  }

  @GetMapping("/addresses")
  List<Address> addresses(@RequestHeader(value = AUTH, required = false) String auth) {
    return details.addresses(customer(auth));
  }

  @PostMapping("/addresses")
  @ResponseStatus(HttpStatus.CREATED)
  Address addAddress(@RequestHeader(value = AUTH, required = false) String auth, @Valid @RequestBody AddressDraft input) {
    return details.addAddress(customer(auth), input);
  }

  @PutMapping("/addresses/{id}")
  Address updateAddress(@RequestHeader(value = AUTH, required = false) String auth, @PathVariable UUID id,
                        @Valid @RequestBody AddressDraft input) {
    return details.updateAddress(customer(auth), id, input);
  }

  @DeleteMapping("/addresses/{id}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void removeAddress(@RequestHeader(value = AUTH, required = false) String auth, @PathVariable UUID id) {
    details.removeAddress(customer(auth), id);
  }

  @GetMapping("/appointments")
  List<Appointment> appointments(@RequestHeader(value = AUTH, required = false) String auth) {
    return details.appointments(customer(auth));
  }

  @PostMapping("/appointments")
  @ResponseStatus(HttpStatus.CREATED)
  Appointment addAppointment(@RequestHeader(value = AUTH, required = false) String auth,
                             @Valid @RequestBody AppointmentDraft input) {
    return details.addAppointment(customer(auth), input);
  }

  @DeleteMapping("/appointments/{id}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void removeAppointment(@RequestHeader(value = AUTH, required = false) String auth, @PathVariable UUID id) {
    details.removeAppointment(customer(auth), id);
  }

  private UUID customer(String auth) {
    return identity.require(auth, "NGUOI_DUNG").id();
  }
}

package com.team.health.consultation.adapter.web;

import com.team.health.consultation.application.ConsultationService;
import com.team.health.identity.application.Identity;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/me/consultations")
class CustomerConsultationController {
  private static final String AUTH = "Authorization";
  private final Identity identity;
  private final ConsultationService consultations;

  CustomerConsultationController(Identity identity, ConsultationService consultations) {
    this.identity = identity;
    this.consultations = consultations;
  }

  @GetMapping
  List<ConsultationService.Consultation> list(@RequestHeader(value = AUTH, required = false) String auth,
                                            @RequestParam(defaultValue = "0") int page) {
    return consultations.listOwned(customer(auth), page);
  }

  @PostMapping
  @ResponseStatus(HttpStatus.CREATED)
  ConsultationService.View open(@RequestHeader(value = AUTH, required = false) String auth,
                                @Valid @RequestBody ConsultationController.Content input) {
    return consultations.open(customer(auth), input.text());
  }

  @GetMapping("/{id}")
  ConsultationService.View detail(@RequestHeader(value = AUTH, required = false) String auth, @PathVariable UUID id) {
    return consultations.viewForPatient(customer(auth), id);
  }

  @PostMapping("/{id}/messages")
  @ResponseStatus(HttpStatus.CREATED)
  ConsultationService.Message send(@RequestHeader(value = AUTH, required = false) String auth, @PathVariable UUID id,
                                   @Valid @RequestBody ConsultationController.Content input) {
    return consultations.sendAsPatient(customer(auth), id, input.text());
  }

  private UUID customer(String auth) {
    return identity.require(auth, "NGUOI_DUNG").id();
  }
}

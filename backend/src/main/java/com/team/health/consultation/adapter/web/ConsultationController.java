package com.team.health.consultation.adapter.web;

import com.team.health.consultation.application.ConsultationService;
import com.team.health.identity.application.Identity;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/pharmacist/consultations")
class ConsultationController {
  private static final String AUTHORIZATION = "Authorization";
  private final Identity identity;
  private final ConsultationService consultations;

  ConsultationController(Identity identity, ConsultationService consultations) {
    this.identity = identity;
    this.consultations = consultations;
  }

  @GetMapping
  List<ConsultationService.Consultation> queue(@RequestHeader(value = AUTHORIZATION, required = false) String auth) {
    return consultations.queue(pharmacist(auth));
  }

  @PostMapping("/{id}/claim")
  ConsultationService.View claim(@RequestHeader(value = AUTHORIZATION, required = false) String auth,
                                  @PathVariable UUID id) {
    return consultations.claim(pharmacist(auth), id);
  }

  @PostMapping("/{id}/prescription")
  @ResponseStatus(HttpStatus.CREATED)
  ConsultationService.Issued issue(@RequestHeader(value = AUTHORIZATION, required = false) String auth,
                                    @PathVariable UUID id, @Valid @RequestBody ConsultationService.Draft draft) {
    return consultations.issue(pharmacist(auth), id, draft);
  }

  @GetMapping("/{id}")
  ConsultationService.View detail(@RequestHeader(value = AUTHORIZATION, required = false) String auth,
                                  @PathVariable UUID id) {
    return consultations.viewForPharmacist(pharmacist(auth), id);
  }

  @PostMapping("/{id}/messages")
  @ResponseStatus(HttpStatus.CREATED)
  ConsultationService.Message message(@RequestHeader(value = AUTHORIZATION, required = false) String auth,
                                       @PathVariable UUID id, @Valid @RequestBody Content input) {
    return consultations.sendAsPharmacist(pharmacist(auth), id, input.text());
  }

  @PostMapping("/{id}/close")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void close(@RequestHeader(value = AUTHORIZATION, required = false) String auth, @PathVariable UUID id) {
    consultations.close(pharmacist(auth), id);
  }

  record Content(@NotBlank @Size(max = 2000) String text) {}

  private UUID pharmacist(String auth) {
    return identity.require(auth, "DUOC_SI").id();
  }
}

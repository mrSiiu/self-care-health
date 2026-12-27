package com.team.health.prescription;

import static com.team.health.shared.ApiErrors.badRequest;

import com.team.health.identity.Identity;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import java.net.URI;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.servlet.mvc.method.annotation.StreamingResponseBody;

@RestController
@RequestMapping("/api/v1")
class PrescriptionController {
  private static final String AUTHORIZATION = "Authorization";
  private final Identity identity;
  private final PrescriptionService service;
  private final PrescriptionFiles files;

  PrescriptionController(Identity identity, PrescriptionService service, PrescriptionFiles files) {
    this.identity = identity;
    this.service = service;
    this.files = files;
  }

  @PostMapping(path = "/me/prescriptions", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
  ResponseEntity<Created> upload(@RequestHeader(value = AUTHORIZATION, required = false) String auth,
                                 @RequestPart("file") MultipartFile file) {
    UUID id = service.upload(user(auth), file);
    return ResponseEntity.accepted().location(URI.create("/api/v1/me/prescriptions/" + id))
        .body(new Created(id, "CHO_XAC_NHAN"));
  }

  @GetMapping("/me/prescriptions/{id}")
  PrescriptionService.View view(@RequestHeader(value = AUTHORIZATION, required = false) String auth,
                                @PathVariable UUID id) {
    return service.view(id, user(auth));
  }

  @GetMapping("/me/prescriptions")
  List<PrescriptionService.ListEntry> list(@RequestHeader(value = AUTHORIZATION, required = false) String auth,
                                          @RequestParam(defaultValue = "0") int page) {
    return service.list(user(auth), page);
  }

  @PutMapping("/me/prescriptions/{id}/items")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void edit(@RequestHeader(value = AUTHORIZATION, required = false) String auth, @PathVariable UUID id,
            @Valid @RequestBody PrescriptionService.Draft input) {
    service.edit(id, user(auth), input);
  }

  @PostMapping("/me/prescriptions/{id}/confirm")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void confirm(@RequestHeader(value = AUTHORIZATION, required = false) String auth, @PathVariable UUID id,
               @Valid @RequestBody Version input) {
    service.confirm(id, user(auth), input.version());
  }

  @GetMapping("/pharmacist/prescriptions")
  List<PrescriptionService.QueueEntry> queue(@RequestHeader(value = AUTHORIZATION, required = false) String auth,
                                             @RequestParam(defaultValue = "CHO_DUYET") String status) {
    pharmacist(auth);
    if (!"CHO_DUYET".equals(status)) {
      throw badRequest("Hàng chờ chỉ hiển thị đơn ở trạng thái CHO_DUYET.");
    }
    return service.queue();
  }

  @PostMapping("/pharmacist/prescriptions/{id}/claim")
  PrescriptionService.View claim(@RequestHeader(value = AUTHORIZATION, required = false) String auth,
                                 @PathVariable UUID id) {
    return service.claim(id, pharmacist(auth));
  }

  @PostMapping("/pharmacist/prescriptions/{id}/decision")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void decide(@RequestHeader(value = AUTHORIZATION, required = false) String auth, @PathVariable UUID id,
              @Valid @RequestBody PrescriptionService.Decision input) {
    service.decide(id, pharmacist(auth), input);
  }

  @GetMapping("/me/prescriptions/{id}/image")
  ResponseEntity<StreamingResponseBody> ownerImage(
      @RequestHeader(value = AUTHORIZATION, required = false) String auth, @PathVariable UUID id) {
    return image(service.attachment(id, user(auth), false));
  }

  @GetMapping("/pharmacist/prescriptions/{id}/image")
  ResponseEntity<StreamingResponseBody> staffImage(
      @RequestHeader(value = AUTHORIZATION, required = false) String auth, @PathVariable UUID id) {
    return image(service.attachment(id, pharmacist(auth), true));
  }

  private ResponseEntity<StreamingResponseBody> image(String key) {
    MediaType type = key.endsWith(".png") ? MediaType.IMAGE_PNG : MediaType.IMAGE_JPEG;
    var stream = files.open(key);
    return ResponseEntity.ok().contentType(type)
        .header("X-Content-Type-Options", "nosniff").body(output -> {
          try (stream) {
            stream.transferTo(output);
          }
        });
  }

  private UUID user(String auth) {
    return identity.require(auth, "NGUOI_DUNG").id();
  }

  private UUID pharmacist(String auth) {
    return identity.require(auth, "DUOC_SI").id();
  }

  record Version(@NotNull @PositiveOrZero Integer version) {}
  record Created(UUID id, String status) {}
}

package com.team.health.catalog.adapter.web;

import com.team.health.catalog.application.MedicineSuggestions;
import com.team.health.identity.application.Identity;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;
import java.util.List;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;

@RestController
class MedicineSuggestionController {
  private final MedicineSuggestions suggestions;
  private final Identity identity;

  MedicineSuggestionController(MedicineSuggestions suggestions, Identity identity) {
    this.suggestions = suggestions;
    this.identity = identity;
  }

  /** Dùng POST để tên thuốc trên đơn không nằm trong URL. */
  @PostMapping("/api/v1/pharmacist/medicine-suggestions")
  List<MedicineSuggestions.Result> suggest(@RequestHeader(value = "Authorization", required = false) String auth,
                                           @Valid @RequestBody Names input) {
    identity.require(auth, "DUOC_SI");
    return suggestions.suggest(input.names());
  }

  record Names(@NotEmpty @Size(max = 50) List<@NotBlank @Size(max = 255) String> names) {}
}

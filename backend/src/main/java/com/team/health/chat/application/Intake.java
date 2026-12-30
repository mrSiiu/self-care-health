package com.team.health.chat.application;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.List;
import java.util.Map;

public interface Intake {
  Turn ask(String message, String choice, State state);

  static State initialState() {
    return new State("general", Map.of(), 0);
  }

  enum Outcome { ASK, INFO, HANDOFF, URGENT_GUIDANCE }

  record State(@NotNull @Pattern(regexp = "general|symptom_intake|prescription_help|medicine_usage|cabinet_overlap")
               String topic, @NotNull @Size(max = 16) Map<@Size(max = 64) String, @Size(max = 1000) String> answers,
               @JsonProperty("turn_count") @PositiveOrZero int turnCount) {}
  record Choice(@NotBlank @Size(max = 64) String id, @NotBlank @Size(max = 250) String label) {}
  record Summary(@NotBlank @Size(max = 150) String label, @NotBlank @Size(max = 1000) String value) {}
  record Turn(@NotNull Outcome outcome, @NotBlank @Size(max = 100) String code,
              @NotBlank @Size(max = 4000) String message, @NotBlank @Size(max = 1000) String disclaimer,
              @NotNull @Size(max = 15) List<@NotNull @Valid Choice> choices, @NotNull @Valid State state,
              @NotNull @Size(max = 15) List<@NotNull @Valid Summary> summary,
              @JsonProperty("handoff_recommended") boolean handoffRecommended,
              @JsonProperty("handoff_reason") @Size(max = 1000) String handoffReason) {}
}

package com.team.health.chat;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.Valid;
import jakarta.validation.Validator;
import jakarta.validation.constraints.*;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

@Component
class IntakeClient {
  private final RestClient client;
  private final Validator validator;

  IntakeClient(@Value("${intake.url:http://localhost:8000}") String url, Validator validator) {
    var factory = new SimpleClientHttpRequestFactory();
    factory.setConnectTimeout(Duration.ofSeconds(2));
    factory.setReadTimeout(Duration.ofSeconds(4));
    client = RestClient.builder().baseUrl(url).requestFactory(factory).build();
    this.validator = validator;
  }

  Turn ask(String message, String choice, State state) {
    try {
      var result = client.post().uri("/internal/v1/intake/turn")
          .body(new Input(message, choice, state)).retrieve().body(Turn.class);
      if (result != null && validator.validate(result).isEmpty()) {
        return result;
      }
    } catch (RestClientException ignored) {
      // Keep the manual handoff available when the internal service cannot answer.
    }
    return new Turn(Outcome.HANDOFF, "INTAKE_UNAVAILABLE",
        "Trợ lý tạm thời không phản hồi. Bạn có thể gửi yêu cầu hỗ trợ cho dược sĩ.",
        "Trợ lý chỉ thu thập thông tin và hướng dẫn quy trình.", List.of(), state, List.of(), true, "Trợ lý tạm thời không khả dụng.");
  }

  State initialState() {
    return new State("general", Map.of(), 0);
  }

  private record Input(String message, @JsonProperty("choice_id") String choiceId, State state) {}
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

package com.team.health.chat.adapter.integration;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.team.health.chat.application.Intake.*;
import com.team.health.chat.application.Intake;
import io.micrometer.core.instrument.Counter;
import io.micrometer.core.instrument.MeterRegistry;
import jakarta.validation.Validator;
import java.time.Duration;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

@Component
class IntakeClient implements Intake {
  private final RestClient client;
  private final Validator validator;
  private final Counter invalidResponse;
  private final Counter requestFailure;

  IntakeClient(@Value("${intake.url:http://localhost:8000}") String url, Validator validator,
               MeterRegistry registry) {
    var factory = new SimpleClientHttpRequestFactory();
    factory.setConnectTimeout(Duration.ofSeconds(2));
    factory.setReadTimeout(Duration.ofSeconds(4));
    client = RestClient.builder().baseUrl(url).requestFactory(factory).build();
    this.validator = validator;
    invalidResponse = registry.counter("pharmacy.intake.fallback", "reason", "invalid_response");
    requestFailure = registry.counter("pharmacy.intake.fallback", "reason", "request_failed");
  }

  @Override
  public Turn ask(String message, String choice, State state) {
    try {
      var result = client.post().uri("/internal/v1/intake/turn")
          .body(new Input(message, choice, state)).retrieve().body(Turn.class);
      if (result != null && validator.validate(result).isEmpty()) {
        return result;
      }
      invalidResponse.increment();
    } catch (RestClientException ignored) {
      requestFailure.increment();
    }
    return new Turn(Outcome.HANDOFF, "INTAKE_UNAVAILABLE",
        "Trợ lý tạm thời không phản hồi. Bạn có thể gửi yêu cầu hỗ trợ cho dược sĩ.",
        "Trợ lý chỉ thu thập thông tin và hướng dẫn quy trình.", List.of(), state, List.of(), true, "Trợ lý tạm thời không khả dụng.");
  }

  private record Input(String message, @JsonProperty("choice_id") String choiceId, State state) {}
}

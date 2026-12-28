package com.team.health.chat.adapter.integration;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.team.health.chat.application.Intake.*;
import com.team.health.chat.application.Intake;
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

  IntakeClient(@Value("${intake.url:http://localhost:8000}") String url, Validator validator) {
    var factory = new SimpleClientHttpRequestFactory();
    factory.setConnectTimeout(Duration.ofSeconds(2));
    factory.setReadTimeout(Duration.ofSeconds(4));
    client = RestClient.builder().baseUrl(url).requestFactory(factory).build();
    this.validator = validator;
  }

  @Override
  public Turn ask(String message, String choice, State state) {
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

  private record Input(String message, @JsonProperty("choice_id") String choiceId, State state) {}
}

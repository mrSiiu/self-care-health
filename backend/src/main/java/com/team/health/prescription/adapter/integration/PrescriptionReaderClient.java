package com.team.health.prescription.adapter.integration;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.DeserializationFeature;
import com.fasterxml.jackson.databind.MapperFeature;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;
import com.fasterxml.jackson.databind.json.JsonMapper;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import com.team.health.prescription.application.PrescriptionReader;
import com.team.health.prescription.domain.ReadingPolicy;
import io.micrometer.core.instrument.Counter;
import io.micrometer.core.instrument.MeterRegistry;
import jakarta.validation.Valid;
import jakarta.validation.Validator;
import jakarta.validation.constraints.*;
import java.io.IOException;
import java.math.BigDecimal;
import java.time.Duration;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

@Component
class PrescriptionReaderClient implements PrescriptionReader {
  // Số lẻ hoặc chuỗi ở ô số nguyên là dữ liệu sai, không tự cắt thành số khác.
  private static final ObjectMapper JSON = JsonMapper.builder().addModule(new JavaTimeModule())
      .disable(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES, DeserializationFeature.ACCEPT_FLOAT_AS_INT)
      .disable(MapperFeature.ALLOW_COERCION_OF_SCALARS)
      .disable(SerializationFeature.WRITE_DATES_AS_TIMESTAMPS).build();

  private final RestClient client;
  private final Validator validator;
  private final Counter invalidResponse;
  private final Counter requestFailure;

  PrescriptionReaderClient(@Value("${intake.url:http://localhost:8000}") String url,
                           @Value("${prescription.reader.timeout:30s}") Duration timeout,
                           Validator validator, MeterRegistry registry) {
    var factory = new SimpleClientHttpRequestFactory();
    factory.setConnectTimeout(Duration.ofSeconds(2));
    factory.setReadTimeout(timeout);
    client = RestClient.builder().baseUrl(url).requestFactory(factory).build();
    this.validator = validator;
    invalidResponse = registry.counter("pharmacy.prescription.read.fallback", "reason", "invalid_response");
    requestFailure = registry.counter("pharmacy.prescription.read.fallback", "reason", "request_failed");
  }

  @Override
  public Optional<Reading> read(byte[] image, boolean png) {
    byte[] body;
    try {
      body = client.post().uri("/internal/v1/prescriptions/read").contentType(MediaType.MULTIPART_FORM_DATA)
          .body(form(image, png)).retrieve().body(byte[].class);
    } catch (RestClientException ignored) {
      requestFailure.increment();
      return Optional.empty();
    }
    try {
      var output = body == null ? null : JSON.readValue(body, Output.class);
      if (output != null && validator.validate(output).isEmpty()) {
        String raw = JSON.writeValueAsString(output);
        if (!raw.contains("\\u0000")) { // PostgreSQL không lưu được ký tự NUL
          return Optional.of(toReading(output, raw));
        }
      }
    } catch (IOException ignored) {
      // Nội dung lỗi có thể chứa dữ liệu đơn thuốc nên không ghi log.
    }
    invalidResponse.increment();
    return Optional.empty();
  }

  private static LinkedMultiValueMap<String, Object> form(byte[] image, boolean png) {
    var headers = new HttpHeaders();
    headers.setContentType(png ? MediaType.IMAGE_PNG : MediaType.IMAGE_JPEG);
    var file = new ByteArrayResource(image) {
      @Override
      public String getFilename() {
        return png ? "prescription.png" : "prescription.jpg";
      }
    };
    var form = new LinkedMultiValueMap<String, Object>();
    form.add("file", new HttpEntity<>(file, headers));
    return form;
  }

  private static Reading toReading(Output output, String raw) throws JsonProcessingException {
    var lines = new ArrayList<ReadLine>();
    for (var item : output.items()) {
      lines.add(new ReadLine(item.name(), item.quantity(), item.usage(), item.dosePerTime(), item.timesPerDay(),
          item.days(), ReadingPolicy.storedConfidence(item.confidence()),
          item.box() == null ? null : JSON.writeValueAsString(item.box())));
    }
    return new Reading(output.modelVersion(), output.prescribedDate(), lines, raw);
  }

  private record Output(
      @JsonProperty("phien_ban_mo_hinh") @NotBlank @Size(max = 40) String modelVersion,
      @JsonProperty("ngay_ke") LocalDate prescribedDate,
      @JsonProperty("items") @NotEmpty @Size(max = 50) List<@NotNull @Valid Item> items) {}

  // Độ tin cậy bắt buộc có, vì thiếu nó thì dòng sẽ bị hiểu nhầm là nhập tay.
  private record Item(
      @JsonProperty("ten_ai_doc") @Size(max = 255) String name,
      @JsonProperty("so_luong_ke") @Positive Integer quantity,
      @JsonProperty("cach_dung_goc") @Size(max = 500) String usage,
      @JsonProperty("lieu_moi_lan") @Size(max = 60) String dosePerTime,
      @JsonProperty("so_lan_ngay") @Min(1) @Max(24) Integer timesPerDay,
      @JsonProperty("so_ngay") @Min(1) @Max(365) Integer days,
      @JsonProperty("tin_cay") @NotNull @DecimalMin("0") @DecimalMax("1") BigDecimal confidence,
      @JsonProperty("can_kiem_tra") Boolean flagged,
      @JsonProperty("khung_chu") @Size(min = 4, max = 4) List<@NotNull @PositiveOrZero BigDecimal> box) {}
}

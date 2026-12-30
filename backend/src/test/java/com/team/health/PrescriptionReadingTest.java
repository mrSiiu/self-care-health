package com.team.health;

import static org.assertj.core.api.Assertions.assertThat;

import com.fasterxml.jackson.databind.JsonNode;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import com.team.health.prescription.application.PrescriptionImageStore;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.Executors;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.util.LinkedMultiValueMap;

/** Reads prescriptions through a stand-in HTTP server that follows the reader contract. */
@Import(PrescriptionReadingTest.MemoryImages.class)
class PrescriptionReadingTest extends DatabaseIntegrationTest {
  private static final byte[] IMAGE = {(byte) 0xff, (byte) 0xd8, (byte) 0xff, 1, 2, 3};
  private static final String LINE = """
      {"ten_ai_doc":"Mẫu A","so_luong_ke":10,"cach_dung_goc":"Sau ăn","lieu_moi_lan":"1 viên","so_lan_ngay":2,
       "so_ngay":5,"tin_cay":0.9799,"can_kiem_tra":true,"khung_chu":[118,402,640,438]}""";
  private static final String UNCLEAR = """
      {"ten_ai_doc":"Mẫu B","so_luong_ke":null,"cach_dung_goc":null,"lieu_moi_lan":null,"so_lan_ngay":null,
       "so_ngay":null,"tin_cay":0.99,"can_kiem_tra":false,"khung_chu":null}""";
  private static final HttpServer READER = startReader();
  private static volatile Reply reply;

  @Autowired TestRestTemplate http;
  @Autowired JdbcTemplate db;

  interface Reply { void send(HttpExchange exchange, byte[] request) throws IOException; }

  @DynamicPropertySource
  static void readerProperties(DynamicPropertyRegistry registry) {
    registry.add("intake.url", () -> "http://127.0.0.1:" + READER.getAddress().getPort());
    registry.add("prescription.reader.timeout", () -> "1s");
    registry.add("orders.prescription-events.enabled", () -> "false");
  }

  @AfterAll
  static void stopReader() {
    READER.stop(0);
  }

  @Test
  void storesReadingAndKeepsConfidenceWhenCustomerCorrectsLines() {
    var patient = account();
    var other = account();
    UUID rx = upload(patient);
    String path = "/me/prescriptions/" + rx;
    reply = (exchange, request) -> {
      assertThat(exchange.getRequestURI().getPath()).isEqualTo("/internal/v1/prescriptions/read");
      assertThat(new String(request, StandardCharsets.ISO_8859_1)).contains("name=\"file\"")
          .contains(new String(IMAGE, StandardCharsets.ISO_8859_1));
      answer(exchange, 200, reading(today().toString(), LINE, UNCLEAR));
    };
    assertThat(read(rx, null, 0).getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
    assertThat(read(rx, other, 0).getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
    assertThat(read(rx, patient, 1).getStatusCode()).isEqualTo(HttpStatus.CONFLICT);

    var result = body(read(rx, patient, 0), HttpStatus.OK);
    assertThat(result.get("result").asText()).isEqualTo("DA_DOC");
    var view = result.get("prescription");
    assertThat(view.get("version").asInt()).isEqualTo(1);
    assertThat(view.get("status").asText()).isEqualTo("CHO_XAC_NHAN");
    assertThat(view.get("prescribedDate").asText()).isEqualTo(today().toString());
    var first = view.at("/items/0");
    assertThat(first.get("confidence").decimalValue()).isEqualByComparingTo("0.979");
    assertThat(first.get("needsReview").asBoolean()).isTrue();
    assertThat(first.get("edited").asBoolean(true)).isFalse();
    assertThat(first.at("/boundingBox/3").asInt()).isEqualTo(438);
    assertThat(first.get("dosePerTime").asText()).isEqualTo("1 viên");
    assertThat(view.at("/items/1/requestedQuantity").isNull()).isTrue();
    assertThat(read(rx, patient, 1).getStatusCode()).isEqualTo(HttpStatus.CONFLICT);
    String stored = storedReading(rx);
    assertThat(stored).contains("Mẫu A").contains("0.9799");

    // A line without quantity cannot be confirmed and is never filled in.
    assertThat(call(HttpMethod.POST, path + "/confirm", patient, Map.of("version", 1)).getStatusCode())
        .isEqualTo(HttpStatus.CONFLICT);

    UUID kept = UUID.fromString(first.get("id").asText());
    UUID corrected = UUID.fromString(view.at("/items/1/id").asText());
    var same = line(kept, "Mẫu A", 10);
    same.putAll(Map.of("usage", "Sau ăn", "dosePerTime", "1 viên", "timesPerDay", 2, "days", 5));
    var filled = line(corrected, "Mẫu B", 4);
    var added = line(null, "Mẫu C", 1);
    assertThat(save(patient, rx, 1, same, line(UUID.randomUUID(), "Lạ", 1)).getStatusCode())
        .isEqualTo(HttpStatus.CONFLICT);
    assertThat(save(patient, rx, 1, same, same).getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
    assertThat(save(patient, rx, 1, filled, same, added).getStatusCode()).isEqualTo(HttpStatus.NO_CONTENT);

    var saved = body(call(HttpMethod.GET, path, patient, null), HttpStatus.OK);
    assertThat(saved.at("/items/0/id").asText()).isEqualTo(corrected.toString());
    assertThat(saved.at("/items/0/edited").asBoolean()).isTrue();
    assertThat(saved.at("/items/0/confidence").decimalValue()).isEqualByComparingTo("0.99");
    assertThat(saved.at("/items/1/edited").asBoolean(true)).isFalse();
    assertThat(saved.at("/items/1/needsReview").asBoolean()).isTrue();
    assertThat(saved.at("/items/1/boundingBox/0").asInt()).isEqualTo(118);
    assertThat(saved.at("/items/2/confidence").isNull()).isTrue();
    assertThat(saved.at("/items/2/edited").asBoolean()).isTrue();
    assertThat(storedReading(rx)).isEqualTo(stored);
    assertThat(db.queryForObject("SELECT phien_ban_mo_hinh FROM don_thuoc WHERE ai_doc_luc IS NOT NULL AND id = ?",
        String.class, rx)).isEqualTo("mau-1");

    UUID otherRx = upload(other);
    assertThat(save(other, otherRx, 0, line(kept, "Mẫu A", 10)).getStatusCode()).isEqualTo(HttpStatus.CONFLICT);
    assertThat(call(HttpMethod.POST, path + "/confirm", patient, Map.of("version", 2)).getStatusCode())
        .isEqualTo(HttpStatus.NO_CONTENT);
    assertThat(read(rx, patient, 3).getStatusCode()).isEqualTo(HttpStatus.CONFLICT);
  }

  @ParameterizedTest
  @ValueSource(strings = {"422", "503", "slow", "not json", "{}", "no lines", "51 lines", "negative", "fraction",
      "text quantity", "no confidence", "confidence 1.1", "short box", "long name", "nul"})
  void leavesPrescriptionUntouchedWhenReaderFails(String failure) {
    var patient = account();
    UUID rx = upload(patient);
    reply = (exchange, request) -> {
      switch (failure) {
        case "422", "503" -> answer(exchange, Integer.parseInt(failure), "{\"detail\":\"loi\"}");
        case "slow" -> {
          pause(1500);
          answer(exchange, 200, reading(null, LINE));
        }
        case "not json" -> answer(exchange, 200, "<html>");
        case "{}" -> answer(exchange, 200, "{}");
        case "no lines" -> answer(exchange, 200, reading(null));
        case "51 lines" -> answer(exchange, 200, reading(null, java.util.Collections.nCopies(51, LINE).toArray(String[]::new)));
        case "negative" -> answer(exchange, 200, reading(null, LINE.replace(":10,", ":-1,")));
        case "fraction" -> answer(exchange, 200, reading(null, LINE.replace(":10,", ":1.5,")));
        case "text quantity" -> answer(exchange, 200, reading(null, LINE.replace(":10,", ":\"10\",")));
        case "no confidence" -> answer(exchange, 200, reading(null, LINE.replace("0.9799", "null")));
        case "confidence 1.1" -> answer(exchange, 200, reading(null, LINE.replace("0.9799", "1.1")));
        case "short box" -> answer(exchange, 200, reading(null, LINE.replace("[118,402,640,438]", "[1,2,3]")));
        case "long name" -> answer(exchange, 200, reading(null, LINE.replace("Mẫu A", "x".repeat(256))));
        default -> answer(exchange, 200, reading(null, LINE.replace("Mẫu A", "a\\u0000b")));
      }
    };
    var result = body(read(rx, patient, 0), HttpStatus.OK);
    assertThat(result.get("result").asText()).isEqualTo("KHONG_DOC_DUOC");
    assertThat(result.at("/prescription/version").asInt()).isZero();
    assertThat(result.at("/prescription/items").isEmpty()).isTrue();
    assertThat(storedReading(rx)).isNull();
    assertThat(save(patient, rx, 0, line(null, "Nhập tay", 1)).getStatusCode()).isEqualTo(HttpStatus.NO_CONTENT);
    assertThat(call(HttpMethod.POST, "/me/prescriptions/" + rx + "/confirm", patient, Map.of("version", 1))
        .getStatusCode()).isEqualTo(HttpStatus.NO_CONTENT);
  }

  @Test
  void rejectsReadingWhenPrescriptionChangesMeanwhile() {
    var patient = account();
    UUID rx = upload(patient);
    // Saving from inside the reader call also proves that no row lock is held while waiting.
    reply = (exchange, request) -> {
      assertThat(save(patient, rx, 0, line(null, "Nhập tay", 1)).getStatusCode()).isEqualTo(HttpStatus.NO_CONTENT);
      answer(exchange, 200, reading(null, LINE));
    };
    assertThat(read(rx, patient, 0).getStatusCode()).isEqualTo(HttpStatus.CONFLICT);
    var view = body(call(HttpMethod.GET, "/me/prescriptions/" + rx, patient, null), HttpStatus.OK);
    assertThat(view.get("version").asInt()).isEqualTo(1);
    assertThat(view.get("items").size()).isEqualTo(1);
    assertThat(storedReading(rx)).isNull();
  }

  @Test
  void leavesImplausibleDateEmptyAndRequiresImage() {
    var patient = account();
    UUID rx = upload(patient);
    String future = today().plusDays(30).toString();
    reply = (exchange, request) -> answer(exchange, 200, reading(future, LINE));
    var result = body(read(rx, patient, 0), HttpStatus.OK);
    assertThat(result.at("/prescription/prescribedDate").isNull()).isTrue();
    assertThat(storedReading(rx)).contains(future);

    UUID noImage = db.queryForObject("""
        INSERT INTO don_thuoc(nguoi_dung_id, loai, trang_thai) VALUES (?, 'DON_BAC_SI', 'CHO_XAC_NHAN') RETURNING id
        """, UUID.class, patient.id());
    assertThat(read(noImage, patient, 0).getStatusCode()).isEqualTo(HttpStatus.CONFLICT);
  }

  private static HttpServer startReader() {
    try {
      var server = HttpServer.create(new InetSocketAddress(InetAddress.getLoopbackAddress(), 0), 0);
      server.setExecutor(Executors.newVirtualThreadPerTaskExecutor());
      server.createContext("/", exchange -> {
        try (exchange) {
          reply.send(exchange, exchange.getRequestBody().readAllBytes());
        }
      });
      server.start();
      return server;
    } catch (IOException e) {
      throw new IllegalStateException(e);
    }
  }

  private static void answer(HttpExchange exchange, int status, String json) throws IOException {
    byte[] bytes = json.getBytes(StandardCharsets.UTF_8);
    exchange.getResponseHeaders().set("Content-Type", "application/json");
    exchange.sendResponseHeaders(status, bytes.length);
    exchange.getResponseBody().write(bytes);
  }

  private static String reading(String date, String... lines) {
    return "{\"phien_ban_mo_hinh\":\"mau-1\",\"ngay_ke\":" + (date == null ? "null" : "\"" + date + "\"")
        + ",\"items\":[" + String.join(",", lines) + "]}";
  }

  private static void pause(long millis) {
    try {
      Thread.sleep(millis);
    } catch (InterruptedException e) {
      Thread.currentThread().interrupt();
    }
  }

  private static LocalDate today() {
    return LocalDate.now(ZoneId.of("Asia/Ho_Chi_Minh"));
  }

  private String storedReading(UUID rx) {
    return db.queryForObject("SELECT ket_qua_ai::text FROM don_thuoc WHERE id = ?", String.class, rx);
  }

  private static Map<String, Object> line(UUID id, String name, int quantity) {
    var line = new HashMap<String, Object>(Map.of("name", name, "quantity", quantity));
    if (id != null) {
      line.put("id", id);
    }
    return line;
  }

  @SafeVarargs
  private ResponseEntity<JsonNode> save(Account user, UUID rx, int version, Map<String, Object>... lines) {
    return call(HttpMethod.PUT, "/me/prescriptions/" + rx + "/items", user,
        Map.of("version", version, "prescribedDate", today(), "items", List.of(lines)));
  }

  private ResponseEntity<JsonNode> read(UUID rx, Account user, int version) {
    return call(HttpMethod.POST, "/me/prescriptions/" + rx + "/read", user, Map.of("version", version));
  }

  private UUID upload(Account user) {
    var headers = new HttpHeaders();
    headers.setBearerAuth(user.token());
    headers.setContentType(MediaType.MULTIPART_FORM_DATA);
    var form = new LinkedMultiValueMap<String, Object>();
    form.add("file", new ByteArrayResource(IMAGE) {
      @Override
      public String getFilename() {
        return "gia.jpg";
      }
    });
    var created = http.postForEntity("/api/v1/me/prescriptions", new HttpEntity<>(form, headers), JsonNode.class);
    return UUID.fromString(body(created, HttpStatus.ACCEPTED).get("id").asText());
  }

  private Account account() {
    var credentials = Map.of("email", UUID.randomUUID() + "@example.test", "password", "dummy-pass-2026");
    var registration = new HashMap<String, Object>(credentials);
    registration.put("name", "Tài khoản kiểm thử");
    UUID id = UUID.fromString(body(call(HttpMethod.POST, "/auth/register", null, registration), HttpStatus.CREATED)
        .get("id").asText());
    return new Account(id, body(call(HttpMethod.POST, "/auth/login", null, credentials), HttpStatus.OK)
        .get("token").asText());
  }

  private ResponseEntity<JsonNode> call(HttpMethod method, String path, Account user, Object request) {
    var headers = new HttpHeaders();
    if (user != null) {
      headers.setBearerAuth(user.token());
    }
    return http.exchange("/api/v1" + path, method, new HttpEntity<>(request, headers), JsonNode.class);
  }

  private static JsonNode body(ResponseEntity<JsonNode> response, HttpStatus status) {
    assertThat(response.getStatusCode()).as("response %s", response.getBody()).isEqualTo(status);
    return response.getBody();
  }

  private record Account(UUID id, String token) {}

  @TestConfiguration
  static class MemoryImages {
    @Bean
    @Primary
    PrescriptionImageStore memoryImageStore() {
      var images = new ConcurrentHashMap<String, byte[]>();
      return new PrescriptionImageStore() {
        @Override
        public void put(String key, String type, byte[] data) {
          images.put(key, data);
        }

        @Override
        public InputStream open(String key) {
          return new ByteArrayInputStream(images.get(key));
        }

        @Override
        public void delete(String key) {
          images.remove(key);
        }
      };
    }
  }
}

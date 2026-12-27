package com.team.health;

import static org.assertj.core.api.Assertions.assertThat;

import com.fasterxml.jackson.databind.JsonNode;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.http.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.TestPropertySource;

@TestPropertySource(properties = "intake.url=http://127.0.0.1:1")
class BackendFlowTest extends CoSoDuLieuTest {
  @Autowired TestRestTemplate http;
  @Autowired JdbcTemplate db;

  @Test
  void validatesOwnershipReviewsPrescriptionAndReservesStockOnlyOnce() {
    var customer = account();
    var stranger = account();
    var reviewer = account();
    var anotherReviewer = account();
    for (var person : List.of(reviewer, anotherReviewer)) {
      db.update("UPDATE nguoi_dung SET vai_tro = 'DUOC_SI', da_xac_minh = true WHERE id = ?", person.id());
    }
    UUID medicine = insert("""
        INSERT INTO thuoc(ten, slug, ke_don, gia)
        VALUES ('Thuốc mẫu', ?, true, 12000) RETURNING id
        """, UUID.randomUUID().toString());
    String ingredient = "Hoat-chat-" + UUID.randomUUID();
    UUID ingredientId = insert("INSERT INTO hoat_chat(ten) VALUES (?) RETURNING id", ingredient);
    db.update("INSERT INTO thuoc_hoat_chat(thuoc_id, hoat_chat_id) VALUES (?, ?)", medicine, ingredientId);
    var search = body(call(HttpMethod.GET, "/medicines?q=" + ingredient, null, null, null), HttpStatus.OK);
    assertThat(search.at("/items/0/id").asText()).isEqualTo(medicine.toString());
    UUID branch = insert("INSERT INTO nha_thuoc(ten, dia_chi) VALUES ('Demo', 'Demo') RETURNING id");
    UUID expired = insert("""
        INSERT INTO ton_kho(nha_thuoc_id, thuoc_id, so_lo, han_dung, so_luong)
        VALUES (?, ?, 'expired', CURRENT_DATE - 1, 10) RETURNING id
        """, branch, medicine);
    UUID stock = insert("""
        INSERT INTO ton_kho(nha_thuoc_id, thuoc_id, so_lo, han_dung, so_luong)
        VALUES (?, ?, 'valid', CURRENT_DATE + 10, 3) RETURNING id
        """, branch, medicine);
    UUID rx = insert("""
        INSERT INTO don_thuoc(nguoi_dung_id, loai, trang_thai)
        VALUES (?, 'DON_BAC_SI', 'CHO_XAC_NHAN') RETURNING id
        """, customer.id());
    String prescription = "/me/prescriptions/" + rx;
    assertThat(call(HttpMethod.GET, prescription, stranger, null, null).getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
    assertThat(call(HttpMethod.GET, "/pharmacist/prescriptions", stranger, null, null).getStatusCode())
        .isEqualTo(HttpStatus.FORBIDDEN);

    var draft = Map.of("version", 0, "prescribedDate", java.time.LocalDate.now(java.time.ZoneId.of("Asia/Ho_Chi_Minh")).toString(),
        "items", List.of(Map.of("name", "Thuốc mẫu", "quantity", 3)));
    assertThat(call(HttpMethod.PUT, prescription + "/items", customer, draft, null).getStatusCode())
        .isEqualTo(HttpStatus.NO_CONTENT);
    assertThat(call(HttpMethod.POST, prescription + "/confirm", customer, Map.of("version", 0), null).getStatusCode())
        .isEqualTo(HttpStatus.CONFLICT);
    assertThat(call(HttpMethod.POST, prescription + "/confirm", customer, Map.of("version", 1), null).getStatusCode())
        .isEqualTo(HttpStatus.NO_CONTENT);

    String review = "/pharmacist/prescriptions/" + rx;
    var claim = body(call(HttpMethod.POST, review + "/claim", reviewer, null, null), HttpStatus.OK);
    assertThat(call(HttpMethod.POST, review + "/claim", anotherReviewer, null, null).getStatusCode())
        .isEqualTo(HttpStatus.CONFLICT);
    UUID lineId = UUID.fromString(claim.at("/items/0/id").asText());
    var decision = Map.of("status", "DA_DUYET", "version", 2, "items",
        List.of(Map.of("lineId", lineId, "medicineId", medicine, "quantity", 3)));
    assertThat(call(HttpMethod.POST, review + "/decision", reviewer, decision, null).getStatusCode())
        .isEqualTo(HttpStatus.NO_CONTENT);
    assertThat(db.queryForObject("SELECT count(*) FROM nhat_ky_truy_cap WHERE nguoi_xem_id = ?", Integer.class, reviewer.id()))
        .isEqualTo(1);

    var delivery = Map.of("prescriptionId", rx, "branchId", branch, "receipt", "GIAO_HANG", "payment", "ONLINE",
        "address", "Địa chỉ minh họa", "items", List.of(Map.of("lineId", lineId, "quantity", 2)));
    assertThat(call(HttpMethod.POST, "/me/orders", customer, delivery, UUID.randomUUID()).getStatusCode())
        .isEqualTo(HttpStatus.CONFLICT);
    var checkout = Map.of("prescriptionId", rx, "branchId", branch, "receipt", "TAI_QUAY", "payment", "TAI_QUAY",
        "items", List.of(Map.of("lineId", lineId, "quantity", 2)));
    UUID key = UUID.randomUUID();
    var order = body(call(HttpMethod.POST, "/me/orders", customer, checkout, key), HttpStatus.OK);
    var retry = body(call(HttpMethod.POST, "/me/orders", customer, checkout, key), HttpStatus.OK);
    assertThat(order.get("id")).isEqualTo(retry.get("id"));
    assertThat(order.get("total").asInt()).isEqualTo(24000);
    assertThat(stock(stock)).isEqualTo(1);
    assertThat(stock(expired)).isEqualTo(10);
    assertThat(call(HttpMethod.POST, "/me/orders", customer, checkout, UUID.randomUUID()).getStatusCode())
        .isEqualTo(HttpStatus.CONFLICT);

    String cancel = "/me/orders/" + order.get("id").asText() + "/cancel";
    assertThat(call(HttpMethod.POST, cancel, customer, null, null).getStatusCode()).isEqualTo(HttpStatus.NO_CONTENT);
    assertThat(call(HttpMethod.POST, cancel, customer, null, null).getStatusCode()).isEqualTo(HttpStatus.NO_CONTENT);
    assertThat(stock(stock)).isEqualTo(3);
  }

  @Test
  void keepsIntakeSeparateAndRequiresConsentWhenInternalServiceIsDown() {
    var customer = account();
    var stranger = account();
    var session = body(call(HttpMethod.POST, "/chat/sessions", customer, null, null), HttpStatus.CREATED);
    String path = "/chat/sessions/" + session.get("id").asText();
    assertThat(call(HttpMethod.GET, path, stranger, null, null).getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
    var result = body(call(HttpMethod.POST, path + "/messages", customer,
        Map.of("version", 0, "message", "Nội dung minh họa"), null), HttpStatus.OK);
    assertThat(result.at("/turn/code").asText()).isEqualTo("INTAKE_UNAVAILABLE");
    assertThat(call(HttpMethod.POST, path + "/handoff", customer, Map.of("version", 1, "consent", false), null)
        .getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
    var approved = body(call(HttpMethod.POST, path + "/handoff", customer, Map.of("version", 1, "consent", true), null),
        HttpStatus.OK);
    assertThat(approved.get("status").asText()).isEqualTo("HANDOFF_REQUESTED");
    assertThat(db.queryForObject("SELECT count(*) FROM tin_nhan_tu_van WHERE tu_van_id = ?", Integer.class,
        UUID.fromString(approved.get("consultationId").asText()))).isEqualTo(1);

    var staff = account();
    var otherStaff = account();
    db.update("UPDATE nguoi_dung SET vai_tro = 'DUOC_SI', da_xac_minh = true WHERE id IN (?, ?)",
        staff.id(), otherStaff.id());
    String consultation = "/pharmacist/consultations/" + approved.get("consultationId").asText();
    var claimed = body(call(HttpMethod.POST, consultation + "/claim", staff, null, null), HttpStatus.OK);
    assertThat(claimed.at("/messages/0/content").asText()).contains("dược sĩ");
    assertThat(call(HttpMethod.POST, consultation + "/claim", otherStaff, null, null).getStatusCode())
        .isEqualTo(HttpStatus.NOT_FOUND);
    UUID otc = insert("INSERT INTO thuoc(ten, slug, ke_don, gia) VALUES ('OTC mẫu', ?, false, 12000) RETURNING id",
        UUID.randomUUID().toString());
    var sheet = body(call(HttpMethod.POST, consultation + "/prescription", staff,
        Map.of("items", List.of(Map.of("medicineId", otc, "quantity", 2))), null), HttpStatus.CREATED);
    var customerSheet = body(call(HttpMethod.GET, "/me/prescriptions/" + sheet.get("id").asText(),
        customer, null, null), HttpStatus.OK);
    assertThat(customerSheet.get("type").asText()).isEqualTo("PHIEU_DUOC_SI");
    assertThat(customerSheet.at("/items/0/approvedQuantity").asInt()).isZero();
  }

  private Account account() {
    String email = UUID.randomUUID() + "@example.test";
    String password = "dummy-pass-2026";
    var registered = body(call(HttpMethod.POST, "/auth/register", null,
        Map.of("email", email, "password", password, "name", "Tài khoản kiểm thử"), null), HttpStatus.CREATED);
    var logged = body(call(HttpMethod.POST, "/auth/login", null, Map.of("email", email, "password", password), null), HttpStatus.OK);
    return new Account(UUID.fromString(registered.get("id").asText()), logged.get("token").asText());
  }

  private ResponseEntity<JsonNode> call(HttpMethod method, String path, Account user, Object request, UUID key) {
    var headers = new HttpHeaders();
    if (user != null) {
      headers.setBearerAuth(user.token());
    }
    if (key != null) {
      headers.set("Idempotency-Key", key.toString());
    }
    return http.exchange("/api/v1" + path, method, new HttpEntity<>(request, headers), JsonNode.class);
  }

  private static JsonNode body(ResponseEntity<JsonNode> response, HttpStatus status) {
    assertThat(response.getStatusCode()).as("response %s", response.getBody()).isEqualTo(status);
    return response.getBody();
  }

  private int stock(UUID id) {
    return db.queryForObject("SELECT so_luong FROM ton_kho WHERE id = ?", Integer.class, id);
  }

  private UUID insert(String statement, Object... values) {
    return db.queryForObject(statement, UUID.class, values);
  }

  private record Account(UUID id, String token) {}
}

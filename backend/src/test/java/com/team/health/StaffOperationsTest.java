package com.team.health;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

import com.fasterxml.jackson.databind.JsonNode;
import com.team.health.staff.application.InvoiceProvider;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.http.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

class StaffOperationsTest extends DatabaseIntegrationTest {
  @Autowired JdbcTemplate db;
  @Autowired TestRestTemplate http;
  @MockitoBean InvoiceProvider provider;

  @Test
  void assistedOrderingRequiresConsentAndCustomerCheckoutBeforeCounterReceiptAndInvoice() {
    var admin = account("ADMIN");
    var staff = account("DUOC_SI");
    var customer = account("NGUOI_DUNG");
    var stranger = account("NGUOI_DUNG");
    UUID branch = branch();
    UUID otherBranch = branch();
    String scope = "/pharmacist/branches/" + branch;
    for (String capability : List.of("LOOKUP", "ASSIST", "COUNTER", "INVOICE")) {
      grant(admin, staff, branch, capability);
    }
    String phone = "+1999" + (1_000_000 + java.util.concurrent.ThreadLocalRandom.current().nextInt(9_000_000));
    expect(HttpMethod.PUT, "/admin/customers/" + customer.id() + "/verified-phone", admin, Map.of("phone", phone),
        null, HttpStatus.NO_CONTENT);
    expect(HttpMethod.POST, scope + "/customers/lookup", staff, Map.of("phone", phone), null, HttpStatus.NOT_FOUND);
    expect(HttpMethod.PUT, "/me/branch-assistance/" + branch, customer, null, null, HttpStatus.NO_CONTENT);
    expect(HttpMethod.POST, "/pharmacist/branches/" + otherBranch + "/customers/lookup", staff,
        Map.of("phone", phone), null, HttpStatus.FORBIDDEN);

    UUID medicine = medicine(true);
    UUID lot = lot(branch, medicine, 5);
    UUID[] approved = approve(customer, staff, medicine);
    var draft = Map.of("customerId", customer.id(), "prescriptionId", approved[0], "approvedVersion", 3,
        "items", List.of(Map.of("lineId", approved[1], "quantity", 2)));
    UUID proposalKey = UUID.randomUUID();
    var proposal = expect(HttpMethod.POST, scope + "/assisted-orders", staff, draft, proposalKey, HttpStatus.OK);
    assertThat(proposal.get("pickupOnly").asBoolean()).isTrue();
    assertThat(proposal.get("quotedTotal").asInt()).isEqualTo(24000);
    assertThat(proposal.has("checkoutKey")).isFalse();
    assertThat(stock(lot)).isEqualTo(5);
    assertThat(expect(HttpMethod.POST, scope + "/assisted-orders", staff, draft, proposalKey, HttpStatus.OK)
        .get("id")).isEqualTo(proposal.get("id"));
    String accept = "/me/assisted-orders/" + proposal.get("id").asText() + "/accept";
    var pickup = Map.of("receipt", "TAI_QUAY", "payment", "TAI_QUAY");
    expect(HttpMethod.POST, accept, stranger, pickup, null, HttpStatus.NOT_FOUND);
    expect(HttpMethod.POST, accept, customer, Map.of("receipt", "GIAO_HANG", "payment", "ONLINE"), null, HttpStatus.CONFLICT);
    var order = expect(HttpMethod.POST, accept, customer, pickup, null, HttpStatus.OK);
    assertThat(expect(HttpMethod.POST, accept, customer, pickup, null, HttpStatus.OK).get("id")).isEqualTo(order.get("id"));
    assertThat(stock(lot)).isEqualTo(3);

    var lookup = expect(HttpMethod.POST, scope + "/customers/lookup", staff, Map.of("phone", phone), null, HttpStatus.OK);
    assertThat(lookup.at("/customer/maskedPhone").asText()).isEqualTo("***" + phone.substring(phone.length() - 4));
    assertThat(lookup.at("/orders/0/id")).isEqualTo(order.get("id"));
    assertThat(db.queryForObject("""
        SELECT count(*) FROM nhat_ky_truy_cap WHERE nguoi_xem_id = ? AND chu_ho_so_id = ?
          AND hanh_dong = 'TRA_DON_CU_TAI_CHI_NHANH'
        """, Integer.class, staff.id(), customer.id())).isEqualTo(1);
    expect(HttpMethod.DELETE, "/me/branch-assistance/" + branch, customer, null, null, HttpStatus.NO_CONTENT);
    expect(HttpMethod.POST, scope + "/customers/lookup", staff, Map.of("phone", phone), null, HttpStatus.NOT_FOUND);
    expect(HttpMethod.POST, scope + "/assisted-orders", staff, draft, UUID.randomUUID(), HttpStatus.NOT_FOUND);

    String orderId = order.get("id").asText();
    String orderScope = scope + "/orders/" + orderId;
    String receiptPath = orderScope + "/receipt";
    String invoicePath = orderScope + "/invoice";
    var payment = Map.of("cash", 10000, "transfer", 14000, "transferReference", "DEMO-REF");
    expect(HttpMethod.PUT, receiptPath, staff, payment, null, HttpStatus.CONFLICT);
    expect(HttpMethod.POST, invoicePath, staff, null, null, HttpStatus.CONFLICT);
    advance(admin, orderId, "MOI", "DANG_CHUAN_BI");
    advance(admin, orderId, "DANG_CHUAN_BI", "SAN_SANG");
    advance(admin, orderId, "SAN_SANG", "HOAN_TAT");
    expect(HttpMethod.PUT, receiptPath, staff, Map.of("cash", 12, "transfer", 0), null, HttpStatus.CONFLICT);
    var receipt = expect(HttpMethod.PUT, receiptPath, staff, payment, null, HttpStatus.OK);
    assertThat(expect(HttpMethod.PUT, receiptPath, staff, payment, null, HttpStatus.OK)).isEqualTo(receipt);
    var now = OffsetDateTime.now().withOffsetSameInstant(java.time.ZoneOffset.UTC);
    var summary = expect(HttpMethod.GET, scope + "/shift-summary?from=" + now.minusHours(1) + "&to=" + now.plusHours(1),
        staff, null, null, HttpStatus.OK);
    assertThat(summary.at("/totals/cash").asInt()).isEqualTo(10000);
    assertThat(summary.at("/totals/transfer").asInt()).isEqualTo(14000);
    assertThat(summary.at("/totals/total").asInt()).isEqualTo(24000);
    assertThat(summary.at("/totals/receipts").asInt()).isEqualTo(1);

    assertThat(expect(HttpMethod.POST, invoicePath, staff, null, null, HttpStatus.OK)
        .get("status").asText()).isEqualTo("PENDING");
    byte[] pdf = "%PDF-1.4 TEST FIXTURE".getBytes(StandardCharsets.US_ASCII);
    when(provider.configured()).thenReturn(true);
    when(provider.issue(any(UUID.class), anyString())).thenThrow(new IllegalStateException("demo gateway timeout"))
        .thenReturn(new InvoiceProvider.Issued("DEMO-0001", pdf));
    var failed = expect(HttpMethod.POST, invoicePath, staff, null, null, HttpStatus.OK);
    assertThat(failed.get("status").asText()).isEqualTo("RETRYABLE");
    var issued = expect(HttpMethod.POST, invoicePath, staff, null, null, HttpStatus.OK);
    assertThat(issued.get("status").asText()).isEqualTo("ISSUED");
    expect(HttpMethod.POST, invoicePath, staff, null, null, HttpStatus.OK);
    verify(provider, times(2)).issue(eq(UUID.fromString(issued.get("id").asText())), anyString());
    var downloaded = http.exchange("/api/v1" + invoicePath + "/pdf", HttpMethod.GET, request(staff, null, null), byte[].class);
    assertThat(downloaded.getStatusCode()).isEqualTo(HttpStatus.OK);
    assertThat(downloaded.getBody()).isEqualTo(pdf);
    assertThat(downloaded.getHeaders().getCacheControl()).isEqualTo("no-store");
  }

  @Test
  void transfersDebitSourceOnlyAtDispatchAndCreditDestinationOnlyOnce() {
    var admin = account("ADMIN");
    var sender = account("DUOC_SI");
    var receiver = account("DUOC_SI");
    UUID source = branch();
    UUID destination = branch();
    UUID medicine = medicine(false);
    UUID lot = lot(source, medicine, 8);
    grant(admin, sender, source, "TRANSFER");
    grant(admin, receiver, destination, "TRANSFER");

    var draft = Map.of("destination", destination, "sourceLot", lot, "quantity", 3);
    String origin = "/pharmacist/branches/" + source + "/transfers";
    String target = "/pharmacist/branches/" + destination + "/transfers";
    UUID key = UUID.randomUUID();
    var transfer = expect(HttpMethod.POST, origin, sender, draft, key, HttpStatus.OK);
    assertThat(stock(lot)).isEqualTo(8);
    var id = transfer.get("id");
    assertThat(expect(HttpMethod.POST, origin, sender, draft, key, HttpStatus.OK).get("id")).isEqualTo(id);
    String dispatch = origin + "/" + id.asText() + "/status";
    String receive = target + "/" + id.asText() + "/status";
    expect(HttpMethod.PUT, dispatch, receiver, Map.of("target", "IN_TRANSIT"), null, HttpStatus.FORBIDDEN);
    expect(HttpMethod.PUT, dispatch, sender, Map.of("target", "IN_TRANSIT"), null, HttpStatus.OK);
    expect(HttpMethod.PUT, dispatch, sender, Map.of("target", "IN_TRANSIT"), null, HttpStatus.OK);
    assertThat(stock(lot)).isEqualTo(5);
    assertThat(quantity(destination, medicine)).isZero();
    expect(HttpMethod.PUT, receive, receiver, Map.of("target", "RECEIVED", "receivedQuantity", 2), null, HttpStatus.CONFLICT);
    expect(HttpMethod.PUT, receive, receiver, Map.of("target", "RECEIVED", "receivedQuantity", 3), null, HttpStatus.OK);
    expect(HttpMethod.PUT, receive, receiver, Map.of("target", "RECEIVED", "receivedQuantity", 3), null, HttpStatus.OK);
    assertThat(quantity(destination, medicine)).isEqualTo(3);
    assertThat(stock(lot)).isEqualTo(5);
  }

  private int quantity(UUID branch, UUID medicine) {
    return db.queryForObject("SELECT coalesce(sum(so_luong), 0) FROM ton_kho WHERE nha_thuoc_id=? AND thuoc_id=?",
        Integer.class, branch, medicine);
  }

  private void advance(Account admin, String id, String before, String after) {
    expect(HttpMethod.PUT, "/admin/orders/" + id + "/status", admin, Map.of("expected", before, "target", after),
        null, HttpStatus.NO_CONTENT);
  }

  private UUID[] approve(Account customer, Account staff, UUID medicine) {
    UUID rx = insert("""
        INSERT INTO don_thuoc(nguoi_dung_id, loai, trang_thai)
        VALUES (?, 'DON_BAC_SI', 'CHO_XAC_NHAN') RETURNING id
        """, customer.id());
    String base = "/me/prescriptions/" + rx;
    var today = LocalDate.now(ZoneId.of("Asia/Ho_Chi_Minh"));
    expect(HttpMethod.PUT, base + "/items", customer,
        Map.of("version", 0, "prescribedDate", today, "items", List.of(Map.of("name", "Thuốc demo", "quantity", 3))),
        null, HttpStatus.NO_CONTENT);
    expect(HttpMethod.POST, base + "/confirm", customer, Map.of("version", 1), null, HttpStatus.NO_CONTENT);
    String review = "/pharmacist/prescriptions/" + rx;
    var claimed = expect(HttpMethod.POST, review + "/claim", staff, null, null, HttpStatus.OK);
    UUID line = UUID.fromString(claimed.at("/items/0/id").asText());
    expect(HttpMethod.POST, review + "/decision", staff,
        Map.of("version", 2, "status", "DA_DUYET", "items", List.of(Map.of("lineId", line, "medicineId", medicine, "quantity", 3))),
        null, HttpStatus.NO_CONTENT);
    return new UUID[]{rx, line};
  }

  private void grant(Account admin, Account staff, UUID branch, String capability) {
    expect(HttpMethod.PUT, "/admin/branches/" + branch + "/staff/" + staff.id() + "/capabilities/" + capability,
        admin, null, null, HttpStatus.NO_CONTENT);
  }

  private Account account(String role) {
    String email = UUID.randomUUID() + "@example.test";
    String password = "synthetic-test-only";
    var account = expect(HttpMethod.POST, "/auth/register", null,
        Map.of("email", email, "password", password, "name", "Tài khoản giả lập"), null, HttpStatus.CREATED);
    UUID id = UUID.fromString(account.get("id").asText());
    db.update("UPDATE nguoi_dung SET vai_tro = ?, da_xac_minh = true WHERE id = ?", role, id);
    var login = expect(HttpMethod.POST, "/auth/login", null,
        Map.of("email", email, "password", password), null, HttpStatus.OK);
    return new Account(id, login.get("token").asText());
  }

  private UUID branch() {
    return insert("INSERT INTO nha_thuoc(ten, dia_chi) VALUES ('Chi nhánh demo', 'Địa chỉ giả') RETURNING id");
  }

  private UUID medicine(boolean prescription) {
    return insert("INSERT INTO thuoc(ten, slug, ke_don, gia) VALUES ('Thuốc demo', ?, ?, 12000) RETURNING id",
        UUID.randomUUID().toString(), prescription);
  }

  private UUID lot(UUID branch, UUID medicine, int quantity) {
    return insert("""
        INSERT INTO ton_kho(nha_thuoc_id, thuoc_id, so_lo, han_dung, so_luong)
        VALUES (?, ?, 'DEMO-LOT', CURRENT_DATE + 20, ?) RETURNING id
        """, branch, medicine, quantity);
  }

  private UUID insert(String sql, Object... args) {
    return db.queryForObject(sql, UUID.class, args);
  }

  private int stock(UUID lot) {
    return db.queryForObject("SELECT so_luong FROM ton_kho WHERE id = ?", Integer.class, lot);
  }

  private JsonNode expect(HttpMethod method, String path, Account account, Object payload, UUID key, HttpStatus status) {
    var response = http.exchange("/api/v1" + path, method, request(account, payload, key), JsonNode.class);
    assertThat(response.getStatusCode()).as("%s %s response %s", method, path, response.getBody()).isEqualTo(status);
    return response.getBody();
  }

  private HttpEntity<Object> request(Account account, Object payload, UUID key) {
    var headers = new HttpHeaders();
    if (account != null) {
      headers.setBearerAuth(account.token());
    }
    if (key != null) {
      headers.set("Idempotency-Key", key.toString());
    }
    return new HttpEntity<>(payload, headers);
  }

  private record Account(UUID id, String token) {}
}

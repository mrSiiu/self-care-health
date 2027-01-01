package com.team.health;

import static org.assertj.core.api.Assertions.assertThat;

import com.fasterxml.jackson.databind.JsonNode;
import com.team.health.order.application.PrescriptionEvents;
import io.micrometer.core.instrument.MeterRegistry;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.http.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.TestPropertySource;

@TestPropertySource(properties = {"intake.url=http://127.0.0.1:1", "orders.prescription-events.enabled=false"})
class BackendFlowTest extends DatabaseIntegrationTest {
  @Autowired TestRestTemplate http;
  @Autowired JdbcTemplate db;
  @Autowired PrescriptionEvents prescriptionEvents;
  @Autowired MeterRegistry meters;

  @Test
  void addressAndAppointmentBelongToTheAuthor() {
    var owner = account();
    var stranger = account();
    var address = Map.of("recipient", "Khach CI", "phone", "0900000000", "address", "Dia chi CI");
    var saved = body(call(HttpMethod.POST, "/me/addresses", owner, address, null), HttpStatus.CREATED);
    String addressPath = "/me/addresses/" + saved.get("id").asText();
    assertThat(call(HttpMethod.PUT, addressPath, stranger, address, null).getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
    assertThat(body(call(HttpMethod.GET, "/me/addresses", stranger, null, null), HttpStatus.OK)).isEmpty();
    assertThat(body(call(HttpMethod.PUT, addressPath, owner, address, null), HttpStatus.OK)).isEqualTo(saved);

    var appointment = Map.of("place", "Phong kham CI", "date", LocalDate.now().plusDays(1), "note", "Kiem tra CI");
    var visit = body(call(HttpMethod.POST, "/me/appointments", owner, appointment, null), HttpStatus.CREATED);
    String appointmentPath = "/me/appointments/" + visit.get("id").asText();
    assertThat(call(HttpMethod.DELETE, appointmentPath, stranger, null, null).getStatusCode()).isEqualTo(HttpStatus.NO_CONTENT);
    assertThat(body(call(HttpMethod.GET, "/me/appointments", owner, null, null), HttpStatus.OK).get(0)).isEqualTo(visit);
    assertThat(call(HttpMethod.DELETE, appointmentPath, owner, null, null).getStatusCode()).isEqualTo(HttpStatus.NO_CONTENT);
    assertThat(body(call(HttpMethod.GET, "/me/appointments", owner, null, null), HttpStatus.OK)).isEmpty();
  }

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
    db.update("INSERT INTO di_ung_hoat_chat(nguoi_dung_id, hoat_chat_id) VALUES (?, ?)", customer.id(), ingredientId);
    var safetyRequest = Map.of("version", 2, "medicineIds", List.of(medicine));
    assertThat(call(HttpMethod.POST, review + "/safety-check", anotherReviewer, safetyRequest, null).getStatusCode())
        .isEqualTo(HttpStatus.NOT_FOUND);
    var safety = body(call(HttpMethod.POST, review + "/safety-check", reviewer, safetyRequest, null), HttpStatus.OK);
    assertThat(safety.at("/0/allergy").asBoolean()).isTrue();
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

    var admin = account();
    db.update("UPDATE nguoi_dung SET vai_tro = 'ADMIN' WHERE id = ?", admin.id());
    String status = "/admin/orders/" + order.get("id").asText() + "/status";
    var preparing = Map.of("expected", "MOI", "target", "DANG_CHUAN_BI");
    assertThat(call(HttpMethod.PUT, status, customer, preparing, null).getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN);
    assertThat(call(HttpMethod.PUT, status, admin, Map.of("expected", "MOI", "target", "HOAN_TAT"), null)
        .getStatusCode()).isEqualTo(HttpStatus.CONFLICT);
    assertThat(call(HttpMethod.PUT, status, admin, preparing, null).getStatusCode()).isEqualTo(HttpStatus.NO_CONTENT);
    assertThat(call(HttpMethod.PUT, status, admin, preparing, null).getStatusCode()).isEqualTo(HttpStatus.NO_CONTENT);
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
    var fallback = meters.counter("pharmacy.intake.fallback", "reason", "request_failed");
    double previousFailures = fallback.count();
    var result = body(call(HttpMethod.POST, path + "/messages", customer,
        Map.of("version", 0, "message", "Nội dung minh họa"), null), HttpStatus.OK);
    assertThat(fallback.count()).isEqualTo(previousFailures + 1);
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

    String conversation = "/me/consultations/" + approved.get("consultationId").asText();
    var outgoing = body(call(HttpMethod.POST, conversation + "/messages", customer,
        Map.of("text", "Câu hỏi minh họa"), null), HttpStatus.CREATED);
    assertThat(outgoing.get("senderRole").asText()).isEqualTo("NGUOI_DUNG");
    var answer = body(call(HttpMethod.POST, consultation + "/messages", staff,
        Map.of("text", "Phản hồi minh họa"), null), HttpStatus.CREATED);
    assertThat(answer.get("senderRole").asText()).isEqualTo("DUOC_SI");
    assertThat(call(HttpMethod.GET, conversation, stranger, null, null).getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
    assertThat(body(call(HttpMethod.GET, conversation, customer, null, null), HttpStatus.OK).get("messages").size())
        .isEqualTo(3);
    assertThat(call(HttpMethod.POST, consultation + "/close", staff, null, null).getStatusCode())
        .isEqualTo(HttpStatus.NO_CONTENT);
    assertThat(call(HttpMethod.POST, conversation + "/messages", customer, Map.of("text", "Xin chào"), null)
        .getStatusCode()).isEqualTo(HttpStatus.CONFLICT);
  }

  @Test
  void protectsSchedulesCabinetAndDoctorReportsByOwnerAndConsent() {
    var patient = account();
    var stranger = account();
    var doctor = account();
    var reviewer = account();
    db.update("UPDATE nguoi_dung SET vai_tro = 'BAC_SI', da_xac_minh = true WHERE id = ?", doctor.id());
    db.update("UPDATE nguoi_dung SET vai_tro = 'DUOC_SI', da_xac_minh = true WHERE id = ?", reviewer.id());

    body(call(HttpMethod.PUT, "/me/profile", patient,
        Map.of("name", "Kiểm thử", "zone", "Asia/Ho_Chi_Minh"), null), HttpStatus.OK);
    UUID rx = insert("""
        INSERT INTO don_thuoc(nguoi_dung_id, loai, trang_thai, ngay_ke)
        VALUES (?, 'DON_BAC_SI', 'CHO_XAC_NHAN', (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date) RETURNING id
        """, patient.id());
    newPrescription(patient);
    UUID line = insert("""
        INSERT INTO dong_don_thuoc(don_thuoc_id, thu_tu, ten_ai_doc, so_luong_ke)
        VALUES (?, 1, 'Thuốc minh họa', 2) RETURNING id
        """, rx);
    var today = java.time.LocalDate.now(java.time.ZoneId.of("Asia/Ho_Chi_Minh"));
    var input = Map.of("lineId", line, "start", today, "days", 2, "times", List.of("08:00", "18:00"));
    String schedule = "/me/prescriptions/" + rx + "/schedule";
    assertThat(call(HttpMethod.POST, schedule, patient, input, null).getStatusCode()).isEqualTo(HttpStatus.CONFLICT);
    assertThat(call(HttpMethod.POST, schedule, stranger, input, null).getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
    assertThat(call(HttpMethod.POST, "/me/prescriptions/" + rx + "/confirm", patient,
        Map.of("version", 0), null).getStatusCode()).isEqualTo(HttpStatus.NO_CONTENT);
    assertThat(call(HttpMethod.POST, schedule, patient, input, null).getStatusCode()).isEqualTo(HttpStatus.CONFLICT);
    body(call(HttpMethod.POST, "/pharmacist/prescriptions/" + rx + "/claim", reviewer, null, null), HttpStatus.OK);
    assertThat(call(HttpMethod.POST, "/pharmacist/prescriptions/" + rx + "/decision", reviewer,
        Map.of("version", 1, "status", "DA_DUYET",
            "items", List.of(Map.of("lineId", line, "medicineId", newMedicine(), "quantity", 2))), null).getStatusCode())
        .isEqualTo(HttpStatus.NO_CONTENT);
    var created = body(call(HttpMethod.POST, schedule, patient, input, null), HttpStatus.OK);
    assertThat(body(call(HttpMethod.POST, schedule, patient, input, null), HttpStatus.OK)).isEqualTo(created);
    String range = "/me/doses?from=" + today + "&to=" + today.plusDays(1);
    var doses = body(call(HttpMethod.GET, range, patient, null, null), HttpStatus.OK);
    assertThat(doses.size()).isEqualTo(4);
    assertThat(body(call(HttpMethod.GET, range, stranger, null, null), HttpStatus.OK).isEmpty()).isTrue();
    String taken = "/me/doses/" + doses.get(0).get("id").asText() + "/taken";
    assertThat(call(HttpMethod.POST, taken, stranger, null, null).getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
    var recorded = body(call(HttpMethod.POST, taken, patient, null, null), HttpStatus.OK);
    assertThat(recorded.get("status").asText()).isEqualTo("DA_UONG");
    assertThat(body(call(HttpMethod.POST, taken, patient, null, null), HttpStatus.OK)).isEqualTo(recorded);

    UUID ingredient = insert("INSERT INTO hoat_chat(ten) VALUES (?) RETURNING id", UUID.randomUUID().toString());
    assertThat(call(HttpMethod.PUT, "/me/allergies/" + ingredient, patient, Map.of("note", "Kiểm thử"), null)
        .getStatusCode()).isEqualTo(HttpStatus.NO_CONTENT);
    assertThat(body(call(HttpMethod.GET, "/me/allergies", stranger, null, null), HttpStatus.OK).isEmpty()).isTrue();
    String cabinet = "/me/cabinet";
    for (int index = 0; index < 2; index++) {
      UUID medicine = insert("INSERT INTO thuoc(ten, slug, ke_don) VALUES ('Mẫu', ?, false) RETURNING id",
          UUID.randomUUID().toString());
      db.update("INSERT INTO thuoc_hoat_chat(thuoc_id, hoat_chat_id) VALUES (?, ?)", medicine, ingredient);
      var item = body(call(HttpMethod.POST, cabinet, patient,
          Map.of("medicineId", medicine, "remaining", 2, "status", "DANG_DUNG"), null), HttpStatus.CREATED);
      assertThat(call(HttpMethod.DELETE, cabinet + "/" + item.get("id").asText(), stranger, null, null).getStatusCode())
          .isEqualTo(HttpStatus.NOT_FOUND);
    }
    var inventory = body(call(HttpMethod.GET, cabinet, patient, null, null), HttpStatus.OK);
    assertThat(inventory.at("/overlaps/0/medicines").asInt()).isEqualTo(2);
    assertThat(body(call(HttpMethod.GET, cabinet, stranger, null, null), HttpStatus.OK).get("items").isEmpty()).isTrue();

    var dashboard = body(call(HttpMethod.GET, "/me/dashboard", patient, null, null), HttpStatus.OK);
    assertThat(dashboard.get("pendingPrescriptions").asInt()).isEqualTo(1);
    assertThat(dashboard.get("cabinetItems").asInt()).isEqualTo(2);

    String report = "/doctor/patients/" + patient.id() + "/report";
    assertThat(call(HttpMethod.GET, report, doctor, null, null).getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
    body(call(HttpMethod.POST, "/me/shares", patient, Map.of("doctorId", doctor.id()), null), HttpStatus.OK);
    assertThat(call(HttpMethod.GET, report, doctor, null, null).getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
    assertThat(call(HttpMethod.POST, "/doctor/shares/" + patient.id() + "/accept", doctor, null, null).getStatusCode())
        .isEqualTo(HttpStatus.NO_CONTENT);
    var visible = call(HttpMethod.GET, report, doctor, null, null);
    assertThat(body(visible, HttpStatus.OK).at("/patient/id").asText()).isEqualTo(patient.id().toString());
    assertThat(visible.getHeaders().getCacheControl()).isEqualTo("no-store");
    assertThat(db.queryForObject("""
        SELECT count(*) FROM nhat_ky_truy_cap WHERE nguoi_xem_id = ? AND chu_ho_so_id = ?
        """, Integer.class, doctor.id(), patient.id())).isEqualTo(1);
    assertThat(call(HttpMethod.DELETE, "/me/shares/" + doctor.id(), patient, null, null).getStatusCode())
        .isEqualTo(HttpStatus.NO_CONTENT);
    assertThat(call(HttpMethod.GET, report, doctor, null, null).getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
  }

  @Test
  void blocksScheduleWhilePrescriptionAwaitsReview() {
    var patient = account();
    var reviewer = pharmacist();
    UUID rx = newPrescription(patient);
    UUID line = review(reviewer, patient, rx, newMedicine(), 2, false);

    var blocked = body(call(HttpMethod.POST, "/me/prescriptions/" + rx + "/schedule", patient,
        scheduleInput(line), null), HttpStatus.CONFLICT);
    assertThat(blocked.get("detail").asText()).contains("dược sĩ đã duyệt");
    assertThat(scheduleCount(line)).isZero();
  }

  @Test
  void blocksScheduleForLineApprovedWithZeroQuantity() {
    var patient = account();
    var reviewer = pharmacist();
    UUID rx = newPrescription(patient);
    String path = "/me/prescriptions/" + rx;
    assertThat(call(HttpMethod.PUT, path + "/items", patient, Map.of("version", 0, "prescribedDate", today(),
        "items", List.of(Map.of("name", "Mẫu A", "quantity", 2), Map.of("name", "Mẫu B", "quantity", 2))), null)
        .getStatusCode()).isEqualTo(HttpStatus.NO_CONTENT);
    assertThat(call(HttpMethod.POST, path + "/confirm", patient, Map.of("version", 1), null).getStatusCode())
        .isEqualTo(HttpStatus.NO_CONTENT);
    String review = "/pharmacist/prescriptions/" + rx;
    var claimed = body(call(HttpMethod.POST, review + "/claim", reviewer, null, null), HttpStatus.OK);
    UUID approved = UUID.fromString(claimed.at("/items/0/id").asText());
    UUID declined = UUID.fromString(claimed.at("/items/1/id").asText());
    assertThat(call(HttpMethod.POST, review + "/decision", reviewer, Map.of("version", 2, "status", "DA_DUYET",
        "items", List.of(Map.of("lineId", approved, "medicineId", newMedicine(), "quantity", 2),
            Map.of("lineId", declined, "quantity", 0))), null).getStatusCode()).isEqualTo(HttpStatus.NO_CONTENT);

    var blocked = body(call(HttpMethod.POST, path + "/schedule", patient, scheduleInput(declined), null),
        HttpStatus.CONFLICT);
    assertThat(blocked.get("detail").asText()).contains("không duyệt dòng thuốc này");
    assertThat(scheduleCount(declined)).isZero();
    body(call(HttpMethod.POST, path + "/schedule", patient, scheduleInput(approved), null), HttpStatus.OK);
  }

  @Test
  void hidesDosesAfterApprovalIsRevoked() {
    var patient = account();
    var reviewer = pharmacist();
    UUID rx = newPrescription(patient);
    UUID line = review(reviewer, patient, rx, newMedicine(), 2, true);
    String schedule = "/me/prescriptions/" + rx + "/schedule";
    body(call(HttpMethod.POST, schedule, patient, scheduleInput(line), null), HttpStatus.OK);
    String range = "/me/doses?from=" + today() + "&to=" + today().plusDays(2);
    var doses = body(call(HttpMethod.GET, range, patient, null, null), HttpStatus.OK);
    assertThat(doses.size()).isEqualTo(2);
    assertThat(body(call(HttpMethod.GET, "/me/dashboard", patient, null, null), HttpStatus.OK)
        .at("/nextDose/id").asText()).isEqualTo(doses.get(0).get("id").asText());

    assertThat(call(HttpMethod.POST, "/pharmacist/prescriptions/" + rx + "/decision", reviewer,
        Map.of("version", 3, "status", "TU_CHOI", "reason", "Thu hồi kiểm thử"), null).getStatusCode())
        .isEqualTo(HttpStatus.NO_CONTENT);
    assertThat(body(call(HttpMethod.GET, range, patient, null, null), HttpStatus.OK).isEmpty()).isTrue();
    assertThat(body(call(HttpMethod.GET, "/me/dashboard", patient, null, null), HttpStatus.OK)
        .path("nextDose").isObject()).isFalse();
    assertThat(call(HttpMethod.POST, "/me/doses/" + doses.get(0).get("id").asText() + "/taken", patient, null, null)
        .getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
    assertThat(call(HttpMethod.POST, schedule, patient, scheduleInput(line), null).getStatusCode())
        .isEqualTo(HttpStatus.CONFLICT);
  }

  @Test
  void storesDosageAndLetsReviewerCorrectItBeforeApproval() {
    var patient = account();
    var reviewer = pharmacist();
    UUID rx = newPrescription(patient);
    String path = "/me/prescriptions/" + rx;
    var dosed = Map.of("name", "Mẫu A", "quantity", 6, "usage", "Sau ăn", "dosePerTime", "1 viên",
        "timesPerDay", 2, "days", 3);
    var legacy = Map.of("name", "Mẫu B", "quantity", 2, "usage", "Buổi tối");
    var negative = new java.util.HashMap<String, Object>(dosed);
    negative.put("timesPerDay", -1);
    assertThat(call(HttpMethod.PUT, path + "/items", patient,
        Map.of("version", 0, "prescribedDate", today(), "items", List.of(negative)), null).getStatusCode())
        .isEqualTo(HttpStatus.BAD_REQUEST);
    var draft = Map.of("version", 0, "prescribedDate", today(), "items", List.of(dosed, legacy));
    assertThat(call(HttpMethod.PUT, path + "/items", patient, draft, null).getStatusCode())
        .isEqualTo(HttpStatus.NO_CONTENT);
    var saved = body(call(HttpMethod.GET, path, patient, null, null), HttpStatus.OK);
    assertThat(saved.at("/items/0/dosePerTime").asText()).isEqualTo("1 viên");
    assertThat(saved.at("/items/0/timesPerDay").asInt()).isEqualTo(2);
    assertThat(saved.at("/items/0/days").asInt()).isEqualTo(3);
    assertThat(saved.at("/items/0/needsReview").asBoolean(true)).isFalse();
    assertThat(saved.at("/items/1/dosePerTime").isNull()).isTrue();
    assertThat(saved.at("/items/1/usage").asText()).isEqualTo("Buổi tối");
    UUID line = UUID.fromString(saved.at("/items/0/id").asText());
    UUID untouched = UUID.fromString(saved.at("/items/1/id").asText());

    // Values the prescription reader will store later. No API writes them yet.
    db.update("""
        UPDATE dong_don_thuoc SET da_sua = false, tin_cay = 0.979, khung_chu = '{"x": 1, "y": 2}'::jsonb WHERE id = ?
        """, line);
    db.update("UPDATE dong_don_thuoc SET da_sua = false, tin_cay = 0.98 WHERE id = ?", untouched);
    assertThat(call(HttpMethod.POST, path + "/confirm", patient, Map.of("version", 1), null).getStatusCode())
        .isEqualTo(HttpStatus.NO_CONTENT);
    String review = "/pharmacist/prescriptions/" + rx;
    var claimed = body(call(HttpMethod.POST, review + "/claim", reviewer, null, null), HttpStatus.OK);
    assertThat(claimed.at("/items/0/needsReview").asBoolean()).isTrue();
    assertThat(claimed.at("/items/0/boundingBox/x").asInt()).isEqualTo(1);
    assertThat(claimed.at("/items/0/confidence").decimalValue()).isEqualByComparingTo("0.979");
    assertThat(claimed.at("/items/1/needsReview").asBoolean(true)).isFalse();

    UUID medicine = newMedicine();
    var correction = Map.of("lineId", line, "medicineId", medicine, "quantity", 6, "dosePerTime", "2 viên",
        "timesPerDay", 3, "days", 1, "usage", "Trước ăn");
    var same = Map.of("lineId", untouched, "medicineId", medicine, "quantity", 2);
    var tooMany = Map.of("lineId", untouched, "medicineId", medicine, "quantity", 3);
    assertThat(call(HttpMethod.POST, review + "/decision", reviewer,
        Map.of("version", 2, "status", "DA_DUYET", "items", List.of(correction, tooMany)), null).getStatusCode())
        .isEqualTo(HttpStatus.CONFLICT);
    assertThat(body(call(HttpMethod.GET, path, patient, null, null), HttpStatus.OK)
        .at("/items/0/dosePerTime").asText()).isEqualTo("1 viên");
    assertThat(correctionAudits(patient)).isZero();

    var decision = Map.of("version", 2, "status", "DA_DUYET", "items", List.of(correction, same));
    assertThat(call(HttpMethod.POST, review + "/decision", reviewer, decision, null).getStatusCode())
        .isEqualTo(HttpStatus.NO_CONTENT);
    var approved = body(call(HttpMethod.GET, path, patient, null, null), HttpStatus.OK);
    assertThat(approved.at("/items/0/dosePerTime").asText()).isEqualTo("2 viên");
    assertThat(approved.at("/items/0/timesPerDay").asInt()).isEqualTo(3);
    assertThat(approved.at("/items/0/days").asInt()).isEqualTo(1);
    assertThat(approved.at("/items/0/usage").asText()).isEqualTo("Trước ăn");
    assertThat(approved.at("/items/0/edited").asBoolean()).isTrue();
    assertThat(approved.at("/items/1/edited").asBoolean(true)).isFalse();
    assertThat(approved.at("/items/1/usage").asText()).isEqualTo("Buổi tối");
    assertThat(correctionAudits(patient)).isEqualTo(1);

    body(call(HttpMethod.POST, path + "/schedule", patient, scheduleInput(line), null), HttpStatus.OK);
    var doses = body(call(HttpMethod.GET, "/me/doses?from=" + today() + "&to=" + today().plusDays(2),
        patient, null, null), HttpStatus.OK);
    assertThat(doses.at("/0/dosePerTime").asText()).isEqualTo("2 viên");
    assertThat(doses.at("/0/usage").asText()).isEqualTo("Trước ăn");
    var taken = body(call(HttpMethod.POST, "/me/doses/" + doses.at("/0/id").asText() + "/taken",
        patient, null, null), HttpStatus.OK);
    assertThat(taken.get("dosePerTime").asText()).isEqualTo("2 viên");

    var late = Map.of("version", 3, "status", "DA_DUYET", "items", List.of(correction));
    assertThat(call(HttpMethod.POST, review + "/decision", reviewer, late, null).getStatusCode())
        .isEqualTo(HttpStatus.CONFLICT);
    assertThat(call(HttpMethod.POST, review + "/decision", pharmacist(), late, null).getStatusCode())
        .isEqualTo(HttpStatus.NOT_FOUND);
    assertThat(call(HttpMethod.PUT, path + "/items", patient,
        Map.of("version", 3, "prescribedDate", today(), "items", List.of(dosed)), null).getStatusCode())
        .isEqualTo(HttpStatus.CONFLICT);
  }

  @Test
  void requiresAdministrationForCatalogInventoryAndAccountLocking() {
    var admin = account();
    var customer = account();
    db.update("UPDATE nguoi_dung SET vai_tro = 'ADMIN' WHERE id = ?", admin.id());
    var medicine = Map.of("name", "Hàng minh họa", "slug", UUID.randomUUID().toString(),
        "prescription", false, "price", 12500);
    assertThat(call(HttpMethod.POST, "/admin/medicines", customer, medicine, null).getStatusCode())
        .isEqualTo(HttpStatus.FORBIDDEN);
    var created = body(call(HttpMethod.POST, "/admin/medicines", admin, medicine, null), HttpStatus.CREATED);
    var detail = body(call(HttpMethod.GET, "/medicines/" + medicine.get("slug"), null, null, null), HttpStatus.OK);
    assertThat(detail.at("/medicine/price").asInt()).isEqualTo(12500);
    UUID branch = insert("INSERT INTO nha_thuoc(ten, dia_chi) VALUES ('Mẫu', 'Mẫu') RETURNING id");
    var lot = body(call(HttpMethod.POST, "/admin/inventory", admin,
        Map.of("branchId", branch, "medicineId", created.get("id").asText(), "lot", "MOCK-01",
               "expiresOn", "2030-12-31", "quantity", 7), null), HttpStatus.CREATED);
    String adjust = "/admin/inventory/" + lot.get("id").asText() + "/quantity";
    assertThat(call(HttpMethod.PUT, adjust, admin, Map.of("expected", 6, "quantity", 3), null).getStatusCode())
        .isEqualTo(HttpStatus.CONFLICT);
    assertThat(call(HttpMethod.PUT, adjust, admin, Map.of("expected", 7, "quantity", 3), null).getStatusCode())
        .isEqualTo(HttpStatus.NO_CONTENT);
    assertThat(stock(UUID.fromString(lot.get("id").asText()))).isEqualTo(3);

    String lock = "/admin/users/" + customer.id() + "/lock";
    assertThat(call(HttpMethod.PUT, lock, admin, Map.of("locked", true), null).getStatusCode())
        .isEqualTo(HttpStatus.NO_CONTENT);
    assertThat(call(HttpMethod.GET, "/me/profile", customer, null, null).getStatusCode())
        .isEqualTo(HttpStatus.UNAUTHORIZED);
    assertThat(call(HttpMethod.PUT, lock, admin, Map.of("locked", false), null).getStatusCode())
        .isEqualTo(HttpStatus.NO_CONTENT);
    assertThat(call(HttpMethod.GET, "/me/profile", customer, null, null).getStatusCode())
        .isEqualTo(HttpStatus.UNAUTHORIZED);
  }

  @Test
  void keepsOtcCheckoutSeparateFromAssistedOffersAndConvertsUnitsBeforeFefo() {
    var customer = account();
    var stranger = account();
    var staff = account();
    var admin = account();
    db.update("UPDATE nguoi_dung SET vai_tro = 'DUOC_SI', da_xac_minh = true WHERE id = ?", staff.id());
    db.update("UPDATE nguoi_dung SET vai_tro = 'ADMIN' WHERE id = ?", admin.id());
    UUID branch = insert("INSERT INTO nha_thuoc(ten, dia_chi) VALUES ('Mẫu', 'Mẫu') RETURNING id");
    String slug = UUID.randomUUID().toString();
    UUID otc = insert("INSERT INTO thuoc(ten, slug, ke_don, gia) VALUES ('Mẫu OTC', ?, false, 1000) RETURNING id", slug);
    UUID etc = insert("INSERT INTO thuoc(ten, slug, ke_don, gia) VALUES ('Mẫu ETC', ?, true, 1000) RETURNING id",
        UUID.randomUUID().toString());
    var unitInput = Map.of("name", "Vỉ", "factor", 10, "price", 9000);
    assertThat(call(HttpMethod.PUT, "/admin/medicines/" + otc + "/units/VI", admin, unitInput, null).getStatusCode())
        .isEqualTo(HttpStatus.NO_CONTENT);
    var product = body(call(HttpMethod.GET, "/medicines/" + slug, null, null, null), HttpStatus.OK);
    assertThat(product.at("/units/0/factor").asInt()).isEqualTo(10);

    UUID rxOtc = newPrescription(customer);
    UUID lineOtc = review(staff, customer, rxOtc, otc, 20, true);
    UUID rxEtc = newPrescription(customer);
    UUID lineEtc = review(staff, customer, rxEtc, etc, 2, false);
    String cart = "/me/cart";
    assertThat(body(call(HttpMethod.GET, cart + "/options/" + otc, customer, null, null), HttpStatus.OK)
        .at("/0/lineId").asText()).isEqualTo(lineOtc.toString());
    assertThat(body(call(HttpMethod.GET, cart + "/options/" + otc, stranger, null, null), HttpStatus.OK))
        .isEmpty();
    String entry = cart + "/items/" + lineOtc;
    var selection = Map.of("prescriptionId", rxOtc, "approvedVersion", 3, "branchId", branch, "receipt", "GIAO_HANG",
        "payment", "TAI_QUAY", "quantity", 2, "unitCode", "VI");
    assertThat(call(HttpMethod.PUT, entry, stranger, selection, null).getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
    assertThat(call(HttpMethod.PUT, entry, customer, selection, null).getStatusCode()).isEqualTo(HttpStatus.NO_CONTENT);
    var view = body(call(HttpMethod.GET, cart, customer, null, null), HttpStatus.OK);
    assertThat(view.at("/checkoutGroups/0/total").asInt()).isZero();
    assertThat(view.at("/pendingPrescriptions/0/prescriptionId").asText()).isEqualTo(rxEtc.toString());
    assertThat(view.get("assistedOffers").isEmpty()).isTrue();

    var request = Map.of("prescriptionId", rxOtc, "approvedVersion", 3, "branchId", branch, "receipt", "GIAO_HANG",
        "payment", "TAI_QUAY", "address", "Ví dụ", "expectedTotal", 18000,
        "items", List.of(Map.of("lineId", lineOtc, "quantity", 2, "unitCode", "VI")));
    UUID first = insert("""
        INSERT INTO ton_kho(nha_thuoc_id, thuoc_id, so_lo, han_dung, so_luong)
        VALUES (?, ?, 'MOCK-A', CURRENT_DATE + 10, 7) RETURNING id
        """, branch, otc);
    UUID second = insert("""
        INSERT INTO ton_kho(nha_thuoc_id, thuoc_id, so_lo, han_dung, so_luong)
        VALUES (?, ?, 'MOCK-B', CURRENT_DATE + 20, 12) RETURNING id
        """, branch, otc);
    UUID key = UUID.randomUUID();
    assertThat(call(HttpMethod.POST, "/me/orders", customer, request, key).getStatusCode()).isEqualTo(HttpStatus.CONFLICT);
    assertThat(stock(first)).isEqualTo(7);
    db.update("UPDATE ton_kho SET so_luong = 16 WHERE id = ?", second);
    var ready = body(call(HttpMethod.GET, cart, customer, null, null), HttpStatus.OK);
    assertThat(ready.at("/checkoutGroups/0/total").asInt()).isEqualTo(18000);
    Map<String, Object> quoteInput = Map.of("prescriptionId", rxOtc, "approvedVersion", 3,
        "branchId", branch, "receipt", "GIAO_HANG", "payment", "TAI_QUAY", "items",
        List.of(Map.of("lineId", lineOtc, "quantity", 2, "unitCode", "VI")));
    assertThat(body(call(HttpMethod.POST, "/me/orders/quote", customer, quoteInput, null), HttpStatus.OK)
        .get("total").asInt()).isEqualTo(18000);
    assertThat(call(HttpMethod.POST, "/me/orders/quote", stranger, quoteInput, null).getStatusCode())
        .isEqualTo(HttpStatus.NOT_FOUND);
    assertThat(stock(first)).isEqualTo(7);
    var staleQuote = new java.util.HashMap<String, Object>(request);
    staleQuote.put("expectedTotal", 17999);
    assertThat(call(HttpMethod.POST, "/me/orders", customer, staleQuote, key).getStatusCode()).isEqualTo(HttpStatus.CONFLICT);
    var order = body(call(HttpMethod.POST, "/me/orders", customer, request, key), HttpStatus.OK);
    assertThat(order.get("total").asInt()).isEqualTo(18000);
    assertThat(order.at("/items/0/baseQuantity").asInt()).isEqualTo(20);
    assertThat(stock(first)).isZero();
    assertThat(stock(second)).isEqualTo(3);
    assertThat(body(call(HttpMethod.GET, cart, customer, null, null), HttpStatus.OK).get("checkoutGroups").isEmpty()).isTrue();

    // Retries replay the snapshotted conversion and price even after a catalog change.
    db.update("UPDATE don_vi_ban SET he_so = 12, gia = 11000 WHERE thuoc_id = ? AND ma = 'VI'", otc);
    assertThat(body(call(HttpMethod.POST, "/me/orders", customer, request, key), HttpStatus.OK)).isEqualTo(order);
    String cancel = "/me/orders/" + order.get("id").asText() + "/cancel";
    assertThat(call(HttpMethod.POST, cancel, customer, null, null).getStatusCode()).isEqualTo(HttpStatus.NO_CONTENT);
    assertThat(stock(first)).isEqualTo(7);
    assertThat(stock(second)).isEqualTo(16);

    decide(staff, rxEtc, lineEtc, etc, 2);
    for (int batch = 0; batch < 3; batch++) {
      prescriptionEvents.projectBatch();
    }
    var offered = body(call(HttpMethod.GET, cart, customer, null, null), HttpStatus.OK);
    assertThat(offered.at("/assistedOffers/0/lineId").asText()).isEqualTo(lineEtc.toString());
    assertThat(offered.get("pendingPrescriptions").isEmpty()).isTrue();
    assertThat(body(call(HttpMethod.GET, cart, stranger, null, null), HttpStatus.OK).get("assistedOffers").isEmpty()).isTrue();
    assertThat(db.queryForObject("SELECT count(*) FROM de_xuat_giu_thuoc WHERE don_thuoc_id = ?", Integer.class, rxEtc))
        .isEqualTo(1);

    var etcOrder = Map.of("prescriptionId", rxEtc, "approvedVersion", 3, "branchId", branch, "receipt", "TAI_QUAY",
        "payment", "TAI_QUAY", "items", List.of(Map.of("lineId", lineEtc, "quantity", 1)));
    assertThat(call(HttpMethod.POST, "/pharmacist/prescriptions/" + rxEtc + "/decision", staff,
        Map.of("version", 3, "status", "TU_CHOI", "reason", "Thu hồi kiểm thử"), null).getStatusCode())
        .isEqualTo(HttpStatus.NO_CONTENT);
    assertThat(body(call(HttpMethod.GET, cart, customer, null, null), HttpStatus.OK).get("assistedOffers").isEmpty()).isTrue();
    assertThat(call(HttpMethod.POST, "/me/orders", customer, etcOrder, UUID.randomUUID()).getStatusCode())
        .isEqualTo(HttpStatus.CONFLICT);
    prescriptionEvents.projectBatch();
    assertThat(db.queryForObject("SELECT count(*) FROM de_xuat_giu_thuoc WHERE don_thuoc_id = ?", Integer.class, rxEtc))
        .isZero();
  }

  @Test
  void concurrentBuyersCannotReserveTheSameLastUnit() throws Exception {
    Account first = account();
    Account second = account();
    Account reviewer = account();
    db.update("UPDATE nguoi_dung SET vai_tro = 'DUOC_SI', da_xac_minh = true WHERE id = ?", reviewer.id());
    UUID branch = insert("INSERT INTO nha_thuoc(ten, dia_chi) VALUES ('Mẫu', 'Mẫu') RETURNING id");
    UUID medicine = insert("""
        INSERT INTO thuoc(ten, slug, ke_don, gia) VALUES ('OTC kiểm thử', ?, false, 12000) RETURNING id
        """, UUID.randomUUID().toString());
    UUID lot = insert("""
        INSERT INTO ton_kho(nha_thuoc_id, thuoc_id, so_lo, han_dung, so_luong)
        VALUES (?, ?, 'DEMO-LAST', CURRENT_DATE + 10, 1) RETURNING id
        """, branch, medicine);
    UUID firstRx = newPrescription(first);
    UUID secondRx = newPrescription(second);
    UUID firstLine = review(reviewer, first, firstRx, medicine, 1, true);
    UUID secondLine = review(reviewer, second, secondRx, medicine, 1, true);
    var waiting = new CountDownLatch(2);
    var start = new CountDownLatch(1);

    try (var executor = Executors.newVirtualThreadPerTaskExecutor()) {
      var firstOrder = executor.submit(() -> placeAfterStart(first, firstRx, firstLine, branch, waiting, start));
      var secondOrder = executor.submit(() -> placeAfterStart(second, secondRx, secondLine, branch, waiting, start));
      boolean buyersReady = waiting.await(5, TimeUnit.SECONDS);
      start.countDown();
      assertThat(buyersReady).isTrue();
      assertThat(List.of(firstOrder.get(10, TimeUnit.SECONDS), secondOrder.get(10, TimeUnit.SECONDS)))
          .containsExactlyInAnyOrder(HttpStatus.OK.value(), HttpStatus.CONFLICT.value());
    }

    assertThat(stock(lot)).isZero();
    assertThat(db.queryForObject("SELECT count(*) FROM dat_thuoc WHERE nha_thuoc_id = ?", Integer.class, branch))
        .isEqualTo(1);
    assertThat(db.queryForObject("SELECT sum(so_luong) FROM xuat_lo WHERE ton_kho_id = ?", Integer.class, lot))
        .isEqualTo(1);
  }

  private int placeAfterStart(Account account, UUID rx, UUID line, UUID branch,
                              CountDownLatch waiting, CountDownLatch start) throws InterruptedException {
    var checkout = Map.of("prescriptionId", rx, "branchId", branch, "receipt", "TAI_QUAY", "payment", "TAI_QUAY",
        "items", List.of(Map.of("lineId", line, "quantity", 1)));
    waiting.countDown();
    if (!start.await(5, TimeUnit.SECONDS)) {
      throw new IllegalStateException("Checkout start signal was not received");
    }
    return call(HttpMethod.POST, "/me/orders", account, checkout, UUID.randomUUID()).getStatusCode().value();
  }

  @Test
  void suggestsCatalogMedicinesOnlyToPharmacists() {
    String mark = "Hoatchat" + UUID.randomUUID().toString().replaceAll("[^a-z]", "");
    UUID ingredient = insert("INSERT INTO hoat_chat(ten) VALUES (?) RETURNING id", mark);
    UUID medicine = newMedicine();
    db.update("INSERT INTO thuoc_hoat_chat(thuoc_id, hoat_chat_id, ham_luong) VALUES (?, ?, '500mg')", medicine, ingredient);
    var request = Map.of("names", List.of(mark.toUpperCase() + " (Tên khác) 0,5g", mark + " 250mg"));
    String path = "/pharmacist/medicine-suggestions";
    assertThat(call(HttpMethod.POST, path, null, request, null).getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
    assertThat(call(HttpMethod.POST, path, account(), request, null).getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN);

    var staff = pharmacist();
    assertThat(call(HttpMethod.POST, path, staff, Map.of("names", List.of()), null).getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
    var found = body(call(HttpMethod.POST, path, staff, request, null), HttpStatus.OK);
    assertThat(found.at("/0/items")).hasSize(1);
    assertThat(found.at("/0/items/0/medicine/id").asText()).isEqualTo(medicine.toString());
    assertThat(found.at("/0/items/0/match").asText()).isEqualTo("CUNG_HOAT_CHAT");
    assertThat(found.at("/0/items/0/ingredients/0/strength").asText()).isEqualTo("500mg");
    assertThat(found.at("/1/items")).isEmpty();
  }

  @Test
  void namesUnmatchedLineWhenApproving() {
    var staff = pharmacist();
    var customer = account();
    UUID rx = newPrescription(customer);
    UUID line = review(staff, customer, rx, null, 3, false);
    var item = new java.util.HashMap<String, Object>(Map.of("lineId", line, "quantity", 3));
    item.put("medicineId", null);
    var refused = call(HttpMethod.POST, "/pharmacist/prescriptions/" + rx + "/decision", staff,
        Map.of("version", 2, "status", "DA_DUYET", "items", List.of(item)), null);
    assertThat(body(refused, HttpStatus.BAD_REQUEST).get("detail").asText()).contains("Chưa khớp thuốc", "\"Mẫu\"");
    assertThat(db.queryForObject("SELECT trang_thai FROM don_thuoc WHERE id = ?", String.class, rx)).isEqualTo("CHO_DUYET");
    decide(staff, rx, line, newMedicine(), 3);
  }

  private Account pharmacist() {
    var staff = account();
    db.update("UPDATE nguoi_dung SET vai_tro = 'DUOC_SI', da_xac_minh = true WHERE id = ?", staff.id());
    return staff;
  }

  private UUID newMedicine() {
    return insert("INSERT INTO thuoc(ten, slug, ke_don) VALUES ('Mẫu', ?, false) RETURNING id",
        UUID.randomUUID().toString());
  }

  private static java.time.LocalDate today() {
    return java.time.LocalDate.now(java.time.ZoneId.of("Asia/Ho_Chi_Minh"));
  }

  /** Starts tomorrow so every dose is still upcoming whatever time the test runs. */
  private static Map<String, Object> scheduleInput(UUID line) {
    return Map.of("lineId", line, "start", today().plusDays(1), "days", 1, "times", List.of("08:00", "18:00"));
  }

  private int correctionAudits(Account patient) {
    return db.queryForObject("""
        SELECT count(*) FROM nhat_ky_truy_cap WHERE chu_ho_so_id = ? AND hanh_dong = 'SUA_CACH_DUNG_DON_THUOC'
        """, Integer.class, patient.id());
  }

  private int scheduleCount(UUID line) {
    return db.queryForObject("SELECT count(*) FROM lich_uong WHERE dong_don_id = ?", Integer.class, line);
  }

  private UUID newPrescription(Account patient) {
    return insert("""
        INSERT INTO don_thuoc(nguoi_dung_id, loai, trang_thai)
        VALUES (?, 'DON_BAC_SI', 'CHO_XAC_NHAN') RETURNING id
        """, patient.id());
  }

  private UUID review(Account staff, Account customer, UUID rx, UUID medicine, int quantity, boolean approve) {
    String path = "/me/prescriptions/" + rx;
    var today = java.time.LocalDate.now(java.time.ZoneId.of("Asia/Ho_Chi_Minh"));
    assertThat(call(HttpMethod.PUT, path + "/items", customer,
        Map.of("version", 0, "prescribedDate", today, "items", List.of(Map.of("name", "Mẫu", "quantity", quantity))), null)
        .getStatusCode()).isEqualTo(HttpStatus.NO_CONTENT);
    assertThat(call(HttpMethod.POST, path + "/confirm", customer, Map.of("version", 1), null).getStatusCode())
        .isEqualTo(HttpStatus.NO_CONTENT);
    var claimed = body(call(HttpMethod.POST, "/pharmacist/prescriptions/" + rx + "/claim", staff, null, null), HttpStatus.OK);
    UUID line = UUID.fromString(claimed.at("/items/0/id").asText());
    if (approve) {
      decide(staff, rx, line, medicine, quantity);
    }
    return line;
  }

  private void decide(Account staff, UUID rx, UUID line, UUID medicine, int quantity) {
    assertThat(call(HttpMethod.POST, "/pharmacist/prescriptions/" + rx + "/decision", staff,
        Map.of("version", 2, "status", "DA_DUYET",
            "items", List.of(Map.of("lineId", line, "medicineId", medicine, "quantity", quantity))), null).getStatusCode())
        .isEqualTo(HttpStatus.NO_CONTENT);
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

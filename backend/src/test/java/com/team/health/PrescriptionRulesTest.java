package com.team.health;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.catchThrowable;

import java.sql.SQLException;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.NestedExceptionUtils;
import org.springframework.jdbc.core.JdbcTemplate;

/** Final database-level guard tests for L1, L2 and L4 triggers added in V1, V4, V5, and V11. */
class PrescriptionRulesTest extends DatabaseIntegrationTest {
  private static final String TODAY_VN = "(now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date";

  @Autowired JdbcTemplate db;
  UUID customerId;
  UUID pharmacistId;
  UUID branchId;
  UUID otcMedicineId;
  UUID rxMedicineId;

  @BeforeEach
  void setupFixtures() {
    customerId = createUser("NGUOI_DUNG");
    pharmacistId = createUser("DUOC_SI");
    branchId = insertId("INSERT INTO nha_thuoc (ten, dia_chi) VALUES ('Test Pharmacy', 'Test Address')");
    otcMedicineId = createMedicine(false);
    rxMedicineId = createMedicine(true);
  }

  // ---- 4 cases from V4 ----

  @Test
  @DisplayName("1. Changing prescription type after creation is blocked")
  void blockChangingPrescriptionType() {
    UUID doctorRx = createPrescription("DON_BAC_SI");
    UUID pharmacistNote = createPrescription("PHIEU_DUOC_SI");
    String expectedError = "L2: khong duoc doi loai hoac chu cua don";
    expectBlocked(expectedError, "UPDATE don_thuoc SET loai = 'PHIEU_DUOC_SI' WHERE id = ?", doctorRx);
    expectBlocked(expectedError, "UPDATE don_thuoc SET loai = 'DON_BAC_SI' WHERE id = ?", pharmacistNote);
  }

  @Test
  @DisplayName("2. Switching medicine to Rx while an open pharmacist note references it is blocked")
  void blockSwitchingToRxWithOpenNote() {
    UUID note = createPrescription("PHIEU_DUOC_SI");
    addLine(note, 1, otcMedicineId);
    String expectedError = "L2: con phieu tu van dang mo";
    expectBlocked(expectedError, "UPDATE thuoc SET ke_don = true WHERE id = ?", otcMedicineId);
    submitForReview(note);
    expectBlocked(expectedError, "UPDATE thuoc SET ke_don = true WHERE id = ?", otcMedicineId);
  }

  @Test
  @DisplayName("3. Switching medicine to Rx with active orders is blocked; allowed once completed")
  void blockSwitchingToRxWithActiveOrder() {
    UUID note = createPrescription("PHIEU_DUOC_SI");
    UUID lineId = addLine(note, 1, otcMedicineId);
    approve(note, lineId, 2);
    UUID orderId = placeOrder(note, lineId, 1, "GIAO_HANG", "ONLINE");
    expectBlocked("L2: con don dat chua xong", "UPDATE thuoc SET ke_don = true WHERE id = ?", otcMedicineId);

    db.update("UPDATE dat_thuoc SET trang_thai = 'HOAN_TAT' WHERE id = ?", orderId);
    assertThat(db.update("UPDATE thuoc SET ke_don = true WHERE id = ?", otcMedicineId)).isEqualTo(1);
  }

  @Test
  @DisplayName("4. Modifying medicine or quantity on an approved prescription is blocked")
  void blockModifyingApprovedLine() {
    UUID rx = createPrescription("DON_BAC_SI");
    UUID lineId = addLine(rx, 1, rxMedicineId);
    approve(rx, lineId, 2);
    String expectedError = "L1: don da duyet, khong duoc sua hoac xoa dong thuoc";
    expectBlocked(expectedError, "UPDATE dong_don_thuoc SET thuoc_id = ? WHERE id = ?", otcMedicineId, lineId);
    expectBlocked(expectedError, "UPDATE dong_don_thuoc SET so_luong_duyet = 5 WHERE id = ?", lineId);
    assertThat(db.queryForObject("SELECT thuoc_id FROM dong_don_thuoc WHERE id = ?", UUID.class, lineId))
        .isEqualTo(rxMedicineId);
  }

  // ---- 5 cases from V5 ----

  @Test
  @DisplayName("5. Inserting a line into an approved prescription is blocked")
  void blockAddingLineToApprovedPrescription() {
    UUID rx = approvedDoctorPrescription();
    expectBlocked("L1: don da duyet, khong duoc them dong thuoc",
        "INSERT INTO dong_don_thuoc (don_thuoc_id, thu_tu, thuoc_id, so_luong_duyet) VALUES (?, 2, ?, 1)",
        rx, otcMedicineId);
    assertThat(lineCount(rx)).isEqualTo(1);
  }

  @Test
  @DisplayName("6. Deleting a line from an approved prescription is blocked")
  void blockDeletingLineFromApprovedPrescription() {
    UUID rx = approvedDoctorPrescription();
    expectBlocked("L1: don da duyet, khong duoc sua hoac xoa dong thuoc",
        "DELETE FROM dong_don_thuoc WHERE don_thuoc_id = ?", rx);
    assertThat(lineCount(rx)).isEqualTo(1);
  }

  @Test
  @DisplayName("7. Reopening an approved prescription is blocked")
  void blockReopeningApprovedPrescription() {
    UUID rx = approvedDoctorPrescription();
    for (String status : new String[] {"DANG_DOC", "CHO_XAC_NHAN", "CHO_DUYET"}) {
      expectBlocked("L1: khong duoc chuyen don tu DA_DUYET sang " + status,
          "UPDATE don_thuoc SET trang_thai = ? WHERE id = ?", status, rx);
    }
    assertThat(prescriptionStatus(rx)).isEqualTo("DA_DUYET");
  }

  @Test
  @DisplayName("8. Changing prescribed date on an approved prescription is blocked")
  void blockChangingPrescribedDate() {
    UUID rx = approvedDoctorPrescription();
    expectBlocked("L2: don da duyet, khong duoc doi ngay ke",
        "UPDATE don_thuoc SET ngay_ke = ngay_ke + 3 WHERE id = ?", rx);
  }

  @Test
  @DisplayName("9. Creating a new prescription directly as DA_DUYET is blocked")
  void blockInsertingPreApprovedPrescription() {
    // Populate columns required by V1 CHECK constraints to confirm the trigger enforces the block.
    expectBlocked("L1: don moi phai bat dau tu DANG_DOC hoac CHO_XAC_NHAN",
        "INSERT INTO don_thuoc (nguoi_dung_id, loai, trang_thai, ngay_ke, xac_nhan_luc, duoc_si_id, duyet_luc)"
            + " VALUES (?, 'DON_BAC_SI', 'DA_DUYET', " + TODAY_VN + ", now(), ?, now())",
        customerId, pharmacistId);
  }

  // ---- Revoking a mistakenly approved prescription ----

  @Test
  @DisplayName("10. Revoking a mistakenly approved prescription is allowed and blocks new orders")
  void allowRevokingApprovedPrescription() {
    for (String outcome : new String[] {"TU_CHOI", "KHUYEN_DI_KHAM"}) {
      UUID rx = createPrescription("DON_BAC_SI");
      UUID lineId = addLine(rx, 1, rxMedicineId);
      approve(rx, lineId, 2);
      // Before revocation, placing an order succeeds (leaving 1 of 2 approved units).
      placeOrder(rx, lineId, 1, "TAI_QUAY", "TAI_QUAY");

      assertThat(db.update("UPDATE don_thuoc SET trang_thai = ?, ly_do = 'Approved by mistake' WHERE id = ?", outcome, rx))
          .isEqualTo(1);
      assertThat(prescriptionStatus(rx)).isEqualTo(outcome);

      // trg_kiem_dong_dat from V1 only allows ordering when status is DA_DUYET.
      UUID newOrder = createOrder(rx, "TAI_QUAY", "TAI_QUAY");
      expectBlocked("L1: don chua duoc duyet",
          "INSERT INTO dong_dat_thuoc (dat_thuoc_id, dong_don_id, so_luong) VALUES (?, ?, 1)", newOrder, lineId);
    }
  }

  // ---- L4 from V11 ----

  @Test
  @DisplayName("11. Dose schedules require an approved prescription, a confirmed line and a positive quantity")
  void blockScheduleUnlessLineIsApproved() {
    String expectedError = "L4: dong don chua duoc xac nhan va duyet";
    String addSchedule = "INSERT INTO lich_uong (dong_don_id, bat_dau, so_ngay, gio_uong, mui_gio)"
        + " VALUES (?, CURRENT_DATE, 1, ARRAY['08:00']::time[], 'Asia/Ho_Chi_Minh')";
    UUID rx = createPrescription("DON_BAC_SI");
    UUID approvedLine = addLine(rx, 1, rxMedicineId);
    UUID zeroLine = addLine(rx, 2, otcMedicineId);
    expectBlocked(expectedError, addSchedule, approvedLine);
    submitForReview(rx);
    db.update("UPDATE dong_don_thuoc SET so_luong_duyet = 2 WHERE id = ?", approvedLine);
    expectBlocked(expectedError, addSchedule, approvedLine);

    approve(rx, approvedLine, 2);
    expectBlocked(expectedError, addSchedule, zeroLine);
    db.update("UPDATE dong_don_thuoc SET da_xac_nhan = false WHERE id = ?", approvedLine);
    expectBlocked(expectedError, addSchedule, approvedLine);
    db.update("UPDATE dong_don_thuoc SET da_xac_nhan = true WHERE id = ?", approvedLine);
    assertThat(db.update(addSchedule, approvedLine)).isEqualTo(1);

    UUID revoked = createPrescription("DON_BAC_SI");
    UUID revokedLine = addLine(revoked, 1, rxMedicineId);
    approve(revoked, revokedLine, 2);
    db.update("UPDATE don_thuoc SET trang_thai = 'TU_CHOI', ly_do = 'Approved by mistake' WHERE id = ?", revoked);
    expectBlocked(expectedError, addSchedule, revokedLine);
  }

  // ---- Helpers ----

  private void expectBlocked(String expectedMessage, String sql, Object... params) {
    Throwable thrown = catchThrowable(() -> db.update(sql, params));
    assertThat(thrown).as("Database must block: %s", sql).isNotNull();
    Throwable root = NestedExceptionUtils.getMostSpecificCause(thrown);
    assertThat(root).isInstanceOf(SQLException.class).hasMessageContaining(expectedMessage);
    assertThat(((SQLException) root).getSQLState()).as("error raised by trigger").isEqualTo("P0001");
  }

  private UUID insertId(String insertSql, Object... params) {
    return db.queryForObject(insertSql + " RETURNING id", UUID.class, params);
  }

  private UUID createUser(String role) {
    return insertId("INSERT INTO nguoi_dung (email, mat_khau_bam, ho_ten, vai_tro) VALUES (?, 'unused', 'Test', ?)",
        UUID.randomUUID() + "@example.com", role);
  }

  private UUID createMedicine(boolean prescription) {
    return insertId("INSERT INTO thuoc (ten, slug, ke_don, gia) VALUES ('Test Medicine', ?, ?, 1000)",
        UUID.randomUUID().toString(), prescription);
  }

  private UUID createPrescription(String type) {
    return insertId("INSERT INTO don_thuoc (nguoi_dung_id, loai, trang_thai, ngay_ke) VALUES (?, ?, 'CHO_XAC_NHAN', "
        + TODAY_VN + ")", customerId, type);
  }

  private UUID addLine(UUID prescriptionId, int lineOrder, UUID medicineId) {
    return insertId("INSERT INTO dong_don_thuoc (don_thuoc_id, thu_tu, thuoc_id, so_luong_ke) VALUES (?, ?, ?, 10)",
        prescriptionId, lineOrder, medicineId);
  }

  private void submitForReview(UUID prescriptionId) {
    db.update("UPDATE dong_don_thuoc SET da_xac_nhan = true WHERE don_thuoc_id = ?", prescriptionId);
    db.update("UPDATE don_thuoc SET trang_thai = 'CHO_DUYET', xac_nhan_luc = now() WHERE id = ?", prescriptionId);
  }

  /** Pharmacist sets approved quantity first, then transitions prescription to DA_DUYET. */
  private void approve(UUID prescriptionId, UUID lineId, int quantity) {
    submitForReview(prescriptionId);
    db.update("UPDATE dong_don_thuoc SET so_luong_duyet = ? WHERE id = ?", quantity, lineId);
    db.update("UPDATE don_thuoc SET trang_thai = 'DA_DUYET', duoc_si_id = ?, duyet_luc = now() WHERE id = ?",
        pharmacistId, prescriptionId);
  }

  private UUID approvedDoctorPrescription() {
    UUID rx = createPrescription("DON_BAC_SI");
    approve(rx, addLine(rx, 1, rxMedicineId), 2);
    return rx;
  }

  private UUID createOrder(UUID prescriptionId, String receipt, String payment) {
    return insertId("INSERT INTO dat_thuoc (nguoi_dung_id, don_thuoc_id, nha_thuoc_id, cach_nhan, thanh_toan, dia_chi_giao)"
        + " VALUES (?, ?, ?, ?, ?, 'Test Address')", customerId, prescriptionId, branchId, receipt, payment);
  }

  private UUID placeOrder(UUID prescriptionId, UUID lineId, int quantity, String receipt, String payment) {
    UUID orderId = createOrder(prescriptionId, receipt, payment);
    db.update("INSERT INTO dong_dat_thuoc (dat_thuoc_id, dong_don_id, so_luong) VALUES (?, ?, ?)",
        orderId, lineId, quantity);
    return orderId;
  }

  private String prescriptionStatus(UUID prescriptionId) {
    return db.queryForObject("SELECT trang_thai FROM don_thuoc WHERE id = ?", String.class, prescriptionId);
  }

  private int lineCount(UUID prescriptionId) {
    return db.queryForObject("SELECT count(*) FROM dong_don_thuoc WHERE don_thuoc_id = ?", Integer.class, prescriptionId);
  }
}

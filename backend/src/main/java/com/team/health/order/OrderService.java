package com.team.health.order;

import static com.team.health.shared.ApiErrors.*;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.*;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
class OrderService {
  private static final BigDecimal MAX_TOTAL = new BigDecimal("999999999999");
  private final JdbcClient db;

  OrderService(JdbcClient db) {
    this.db = db;
  }

  @Transactional
  OrderView create(UUID user, UUID key, Request request) {
    if (request.receipt() == Receipt.GIAO_HANG && (request.address() == null || request.address().isBlank())) {
      throw badRequest("Cần địa chỉ giao hàng.");
    }
    String address = request.receipt() == Receipt.GIAO_HANG ? request.address().strip() : null;
    var quantities = new HashMap<UUID, Integer>();
    for (var item : request.items()) {
      if (quantities.putIfAbsent(item.lineId(), item.quantity()) != null) {
        throw badRequest("Không gửi trùng dòng đơn thuốc.");
      }
    }

    // Serialize retries for the same buyer before reserving approved quantities or lots.
    db.sql("SELECT id FROM nguoi_dung WHERE id = :id FOR UPDATE").param("id", user)
        .query(UUID.class).optional().orElseThrow(() -> missing());
    var existing = db.sql(ORDER + " WHERE nguoi_dung_id = :user AND khoa_chong_trung = :key")
        .param("user", user).param("key", key).query(Header.class).optional();
    if (existing.isPresent()) {
      var order = view(existing.get());
      var original = new HashMap<UUID, Integer>();
      order.items().forEach(line -> original.put(line.lineId(), line.quantity()));
      if (!order.prescriptionId().equals(request.prescriptionId()) || !order.branchId().equals(request.branchId())
          || order.receipt() != request.receipt() || order.payment() != request.payment()
          || !Objects.equals(order.address(), address) || !original.equals(quantities)) {
        throw conflict("Mã chống đặt trùng đã được dùng cho yêu cầu khác.");
      }
      return order;
    }

    var prescription = lockPrescription(request.prescriptionId(), user);
    if (!"DA_DUYET".equals(prescription.status())) {
      throw conflict("Chỉ đặt thuốc từ đơn đã được duyệt.");
    }
    db.sql("SELECT id FROM nha_thuoc WHERE id = :id").param("id", request.branchId())
        .query(UUID.class).optional().orElseThrow(() -> missing());

    var lines = db.sql("""
        SELECT dd.id, dd.thuoc_id AS medicine_id, dd.so_luong_duyet AS approved,
               t.gia AS price, t.ke_don AS prescription
        FROM dong_don_thuoc dd JOIN thuoc t ON t.id = dd.thuoc_id
        WHERE dd.don_thuoc_id = :id AND dd.id IN (:lines)
        ORDER BY dd.thuoc_id, dd.id FOR SHARE OF t
        """).param("id", request.prescriptionId()).param("lines", quantities.keySet())
        .query(ApprovedLine.class).list();
    if (lines.size() != quantities.size()) {
      throw conflict("Có dòng thuốc không thuộc đơn hoặc chưa xác định được thuốc.");
    }

    BigDecimal total = BigDecimal.ZERO;
    for (var line : lines) {
      verifyLine(prescription, request, line, quantities.get(line.id()));
      total = total.add(line.price().multiply(BigDecimal.valueOf(quantities.get(line.id()))));
    }
    if (total.compareTo(MAX_TOTAL) > 0) {
      throw badRequest("Tổng tiền vượt giới hạn của đơn đặt.");
    }

    UUID orderId = db.sql("""
        INSERT INTO dat_thuoc(nguoi_dung_id, don_thuoc_id, nha_thuoc_id, cach_nhan, thanh_toan,
                              dia_chi_giao, khoa_chong_trung, tong_tien)
        VALUES (:user, :rx, :branch, :receipt, :payment, :address, :key, :total) RETURNING id
        """).param("user", user).param("rx", request.prescriptionId()).param("branch", request.branchId())
        .param("receipt", request.receipt().name()).param("payment", request.payment().name())
        .param("address", address).param("key", key).param("total", total).query(UUID.class).single();
    for (var line : lines) {
      int sold = quantities.get(line.id());
      db.sql("""
          INSERT INTO dong_dat_thuoc(dat_thuoc_id, dong_don_id, so_luong, don_gia)
          VALUES (:order, :line, :quantity, :price)
          """).param("order", orderId).param("line", line.id()).param("quantity", sold)
          .param("price", line.price()).update();
      reserveLots(orderId, request.branchId(), line, sold);
    }
    return detail(user, orderId);
  }

  private void verifyLine(Prescription rx, Request request, ApprovedLine line, int quantity) {
    if (line.price() == null) {
      throw conflict("Mặt hàng chưa có giá bán.");
    }
    long used = db.sql("""
        SELECT COALESCE(SUM(d.so_luong), 0)
        FROM dong_dat_thuoc d JOIN dat_thuoc o ON o.id = d.dat_thuoc_id
        WHERE d.dong_don_id = :id AND o.trang_thai <> 'DA_HUY'
        """).param("id", line.id()).query(Long.class).single();
    if (used + quantity > line.approved()) {
      throw conflict("Số lượng vượt mức còn lại đã được duyệt.");
    }
    if (line.prescription() && (!"DON_BAC_SI".equals(rx.type()) || rx.prescribedDate() == null ||
        LocalDate.now(ZoneId.of("Asia/Ho_Chi_Minh")).isAfter(rx.prescribedDate().plusDays(5)) ||
        request.receipt() != Receipt.TAI_QUAY || request.payment() != Payment.TAI_QUAY)) {
      throw conflict("Thuốc kê đơn cần đơn bác sĩ còn hạn và chỉ nhận, thanh toán tại quầy.");
    }
  }

  private void reserveLots(UUID order, UUID branch, ApprovedLine line, int quantity) {
    var lots = db.sql("""
        SELECT id, so_luong AS quantity FROM ton_kho
        WHERE nha_thuoc_id = :branch AND thuoc_id = :medicine AND so_luong > 0
        AND han_dung >= (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date
        ORDER BY han_dung, id FOR UPDATE
        """).param("branch", branch).param("medicine", line.medicineId()).query(Lot.class).list();
    int remaining = quantity;
    for (var lot : lots) {
      int picked = Math.min(remaining, lot.quantity());
      db.sql("UPDATE ton_kho SET so_luong = so_luong - :qty WHERE id = :id")
          .param("qty", picked).param("id", lot.id()).update();
      db.sql("""
          INSERT INTO xuat_lo(dat_thuoc_id, dong_don_id, ton_kho_id, so_luong)
          VALUES (:order, :line, :lot, :qty)
          """).param("order", order).param("line", line.id()).param("lot", lot.id()).param("qty", picked).update();
      remaining -= picked;
      if (remaining == 0) {
        return;
      }
    }
    throw conflict("Nhà thuốc đã hết số lượng có thể đặt cho mặt hàng này.");
  }

  List<Header> list(UUID user, int page) {
    if (page < 0) {
      throw badRequest("Số trang không hợp lệ.");
    }
    return db.sql(ORDER + " WHERE nguoi_dung_id = :user ORDER BY tao_luc DESC, id LIMIT 24 OFFSET :offset")
        .param("user", user).param("offset", (long) page * 24).query(Header.class).list();
  }

  OrderView detail(UUID user, UUID id) {
    return view(owned(user, id));
  }

  @Transactional
  void cancel(UUID user, UUID id) {
    var order = owned(user, id);
    lockPrescription(order.prescriptionId(), user);
    var current = owned(user, id);
    if ("DA_HUY".equals(current.status())) {
      return;
    }
    int changed = db.sql("""
        UPDATE dat_thuoc SET trang_thai = 'DA_HUY'
        WHERE id = :id AND nguoi_dung_id = :user AND trang_thai IN ('MOI', 'DANG_CHUAN_BI')
        """).param("id", id).param("user", user).update();
    if (changed != 1) {
      throw conflict("Đơn không còn ở trạng thái cho phép hủy.");
    }
    // Acquire inventory locks in the same medicine/expiry order used for reservations.
    db.sql("""
        SELECT k.id FROM ton_kho k WHERE EXISTS (
          SELECT 1 FROM xuat_lo x WHERE x.dat_thuoc_id = :id AND x.ton_kho_id = k.id AND x.hoan_luc IS NULL
        )
        ORDER BY k.thuoc_id, k.han_dung, k.id FOR UPDATE
        """).param("id", id).query(UUID.class).list();
    db.sql("""
        WITH returned AS (
          UPDATE xuat_lo SET hoan_luc = now() WHERE dat_thuoc_id = :id AND hoan_luc IS NULL
          RETURNING ton_kho_id, so_luong
        ), totals AS (
          SELECT ton_kho_id, SUM(so_luong) AS quantity FROM returned GROUP BY ton_kho_id
        )
        UPDATE ton_kho k SET so_luong = k.so_luong + totals.quantity FROM totals WHERE k.id = totals.ton_kho_id
        """).param("id", id).update();
  }

  private Prescription lockPrescription(UUID id, UUID user) {
    return db.sql("""
        SELECT loai AS type, trang_thai AS status, ngay_ke AS prescribed_date
        FROM don_thuoc WHERE id = :id AND nguoi_dung_id = :user FOR UPDATE
        """).param("id", id).param("user", user).query(Prescription.class).optional().orElseThrow(() -> missing());
  }

  private Header owned(UUID user, UUID id) {
    return db.sql(ORDER + " WHERE id = :id AND nguoi_dung_id = :user")
        .param("id", id).param("user", user).query(Header.class).optional().orElseThrow(() -> missing());
  }

  private OrderView view(Header header) {
    var items = db.sql("""
        SELECT dong_don_id AS line_id, so_luong AS quantity, don_gia AS unit_price
        FROM dong_dat_thuoc WHERE dat_thuoc_id = :id ORDER BY dong_don_id
        """).param("id", header.id()).query(Line.class).list();
    return new OrderView(header.id(), header.prescriptionId(), header.branchId(), Receipt.valueOf(header.receipt()),
        Payment.valueOf(header.payment()), header.address(), header.status(), header.total(), header.createdAt(), items);
  }

  private static final String ORDER = """
      SELECT id, don_thuoc_id AS prescription_id, nha_thuoc_id AS branch_id, cach_nhan AS receipt,
             thanh_toan AS payment, dia_chi_giao AS address, trang_thai AS status,
             tong_tien AS total, tao_luc AS created_at FROM dat_thuoc
      """;

  enum Receipt { TAI_QUAY, GIAO_HANG }
  enum Payment { TAI_QUAY, ONLINE }

  record Request(@NotNull UUID prescriptionId, @NotNull UUID branchId, @NotNull Receipt receipt,
                 @NotNull Payment payment, @Size(max = 255) String address,
                 @NotEmpty @Size(max = 50) List<@NotNull @Valid Item> items) {}
  record Item(@NotNull UUID lineId, @NotNull @Positive Integer quantity) {}
  record Prescription(String type, String status, LocalDate prescribedDate) {}
  record ApprovedLine(UUID id, UUID medicineId, int approved, BigDecimal price, boolean prescription) {}
  record Lot(UUID id, int quantity) {}
  record Header(UUID id, UUID prescriptionId, UUID branchId, String receipt, String payment, String address,
                String status, BigDecimal total, OffsetDateTime createdAt) {}
  record OrderView(UUID id, UUID prescriptionId, UUID branchId, Receipt receipt, Payment payment, String address,
                   String status, BigDecimal total, OffsetDateTime createdAt, List<Line> items) {}
  record Line(UUID lineId, int quantity, BigDecimal unitPrice) {}
}

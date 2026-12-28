package com.team.health.order.domain;

import static com.team.health.shared.BusinessException.*;

import java.math.BigDecimal;
import java.time.LocalDate;

public final class CheckoutPolicy {
  private static final BigDecimal MAX_TOTAL = new BigDecimal("999999999999");

  private CheckoutPolicy() {}

  public static int baseQuantity(int quantity, int factor) {
    long base = (long) quantity * factor;
    if (base <= 0 || base > Integer.MAX_VALUE) {
      throw badRequest("Số lượng quy đổi vượt giới hạn.");
    }
    return (int) base;
  }

  public static void requireApproved(String status) {
    if (!"DA_DUYET".equals(status)) {
      throw conflict("Chỉ đặt thuốc từ đơn đã được duyệt.");
    }
  }

  public static void requireOrderable(BigDecimal price, int approved, long used, int quantity) {
    if (price == null) {
      throw conflict("Mặt hàng chưa có giá bán.");
    }
    if (used + quantity > approved) {
      throw conflict("Số lượng vượt mức còn lại đã được duyệt.");
    }
  }

  public static void requireValidPrescription(String type, LocalDate prescribed, LocalDate today,
                                              boolean pickupAndPayAtCounter) {
    if (!"DON_BAC_SI".equals(type) || prescribed == null || today.isAfter(prescribed.plusDays(5))
        || !pickupAndPayAtCounter) {
      throw conflict("Thuốc kê đơn cần đơn bác sĩ còn hạn và chỉ nhận, thanh toán tại quầy.");
    }
  }

  public static void requireTotalWithinLimit(BigDecimal total) {
    if (total.compareTo(MAX_TOTAL) > 0) {
      throw badRequest("Tổng tiền vượt giới hạn của đơn đặt.");
    }
  }
}

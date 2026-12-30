package com.team.health.prescription.domain;

import static com.team.health.shared.BusinessException.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.ZoneId;

public final class ReviewPolicy {
  private static final ZoneId BUSINESS_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

  private static final BigDecimal TRUSTED_CONFIDENCE = new BigDecimal("0.98");

  private ReviewPolicy() {}

  /** Dòng nhập tay không có độ tin cậy nên không cần đối chiếu lại kết quả đọc. */
  public static boolean needsReview(BigDecimal confidence) {
    return confidence != null && confidence.compareTo(TRUSTED_CONFIDENCE) < 0;
  }

  public static void requireValidDate(LocalDate prescribed) {
    if (isFuture(prescribed)) {
      throw badRequest("Ngày kê không được nằm trong tương lai.");
    }
  }

  static boolean isFuture(LocalDate prescribed) {
    return prescribed != null && prescribed.isAfter(LocalDate.now(BUSINESS_ZONE));
  }

  public static void requireState(String current, String expected) {
    if (!expected.equals(current)) {
      throw conflict("Đơn không còn ở trạng thái cho phép.");
    }
  }

  public static void requireVersion(int current, int expected) {
    if (current != expected) {
      throw conflict("Đơn đã thay đổi hoặc không còn ở trạng thái cho phép.");
    }
  }
}

package com.team.health.prescription.domain;

import static com.team.health.shared.BusinessException.*;

import java.time.LocalDate;
import java.time.ZoneId;

public final class ReviewPolicy {
  private static final ZoneId BUSINESS_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

  private ReviewPolicy() {}

  public static void requireValidDate(LocalDate prescribed) {
    if (prescribed != null && prescribed.isAfter(LocalDate.now(BUSINESS_ZONE))) {
      throw badRequest("Ngày kê không được nằm trong tương lai.");
    }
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

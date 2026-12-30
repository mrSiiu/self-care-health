package com.team.health.prescription.domain;

import static com.team.health.shared.BusinessException.*;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;

/** Điều kiện để máy đọc ảnh đơn và cách ghi nhận kết quả đọc. */
public final class ReadingPolicy {
  private static final int CONFIDENCE_SCALE = 3;

  private ReadingPolicy() {}

  public static void requireReadable(boolean hasImage, boolean hasLines, boolean alreadyRead) {
    if (alreadyRead) {
      throw conflict("Ảnh đơn này đã được đọc. Hãy kiểm tra và sửa các dòng thuốc.");
    }
    if (hasLines) {
      throw conflict("Đơn đã có dòng thuốc nên không đọc ảnh nữa.");
    }
    if (!hasImage) {
      throw conflict("Đơn chưa có ảnh để đọc.");
    }
  }

  /** Làm tròn xuống để 0,9799 không trở thành 0,98 rồi thoát nhãn cần kiểm tra. */
  public static BigDecimal storedConfidence(BigDecimal confidence) {
    return confidence.setScale(CONFIDENCE_SCALE, RoundingMode.FLOOR);
  }

  /** Ngày kê trong tương lai là đọc sai. Để trống cho người dùng điền, vì ngày kê quyết định hạn của đơn. */
  public static LocalDate plausibleDate(LocalDate prescribed) {
    return ReviewPolicy.isFuture(prescribed) ? null : prescribed;
  }
}

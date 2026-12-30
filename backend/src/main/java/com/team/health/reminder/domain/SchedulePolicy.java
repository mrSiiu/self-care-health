package com.team.health.reminder.domain;

import static com.team.health.shared.BusinessException.*;

public final class SchedulePolicy {
  private static final String APPROVED = "DA_DUYET";

  private SchedulePolicy() {}

  public static void requireApprovedPrescription(String status) {
    if (!APPROVED.equals(status)) {
      throw conflict("Chỉ tạo được lịch uống khi dược sĩ đã duyệt đơn và đơn còn hiệu lực.");
    }
  }

  public static void requireApprovedLine(boolean confirmed, int approvedQuantity) {
    if (!confirmed) {
      throw conflict("Dòng thuốc chưa được xác nhận nên chưa tạo được lịch uống.");
    }
    if (approvedQuantity <= 0) {
      throw conflict("Dược sĩ không duyệt dòng thuốc này nên không tạo được lịch uống.");
    }
  }
}

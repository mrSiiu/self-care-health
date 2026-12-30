package com.team.health.prescription.domain;

/** Cách uống của một dòng thuốc như ghi trên đơn. Trường null là chưa ghi nhận. */
public record DosageInstruction(String dosePerTime, Integer timesPerDay, Integer days, String usage) {
  public DosageInstruction {
    dosePerTime = clean(dosePerTime);
    usage = clean(usage);
  }

  /** Trường null trong bản sửa giữ giá trị cũ. Chuỗi trống xóa liều mỗi lần hoặc cách dùng. */
  public DosageInstruction correctedWith(String newDose, Integer newTimes, Integer newDays, String newUsage) {
    return new DosageInstruction(
        newDose == null ? dosePerTime : newDose,
        newTimes == null ? timesPerDay : newTimes,
        newDays == null ? days : newDays,
        newUsage == null ? usage : newUsage);
  }

  private static String clean(String text) {
    return text == null || text.isBlank() ? null : text.strip();
  }
}

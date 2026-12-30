package com.team.health.prescription.application;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

/** Chép lại nội dung ảnh đơn. Rỗng khi dịch vụ lỗi, quá giờ hoặc trả dữ liệu sai hợp đồng. */
public interface PrescriptionReader {
  Optional<Reading> read(byte[] image, boolean png);

  /** Trường không đọc được là null, không suy đoán giá trị. */
  record Reading(String modelVersion, LocalDate prescribedDate, List<ReadLine> lines, String rawJson) {}

  record ReadLine(String name, Integer quantity, String usage, String dosePerTime, Integer timesPerDay,
                  Integer days, BigDecimal confidence, String boundingBox) {}
}

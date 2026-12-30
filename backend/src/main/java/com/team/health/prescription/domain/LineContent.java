package com.team.health.prescription.domain;

import static com.team.health.shared.BusinessException.conflict;

/** Nội dung người dùng xác nhận của một dòng thuốc, dùng để biết dòng có bị sửa hay không. */
public record LineContent(String name, Integer quantity, DosageInstruction instruction) {
  public LineContent {
    name = name == null || name.isBlank() ? null : name.strip();
  }

  public void requireComplete() {
    if (name == null || quantity == null) {
      throw conflict("Có dòng thuốc thiếu tên hoặc số lượng. Hãy điền đủ theo đơn trước khi xác nhận.");
    }
  }
}

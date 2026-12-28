package com.team.health.shared;

public final class BusinessException extends RuntimeException {
  public enum Kind { INVALID, UNAUTHENTICATED, FORBIDDEN, MISSING, CONFLICT, UNAVAILABLE }

  private final Kind kind;

  public BusinessException(Kind kind, String message) {
    super(message);
    this.kind = kind;
  }

  public Kind kind() {
    return kind;
  }

  public static BusinessException badRequest(String message) {
    return new BusinessException(Kind.INVALID, message);
  }

  public static BusinessException missing() {
    return new BusinessException(Kind.MISSING, "Không tìm thấy dữ liệu.");
  }

  public static BusinessException conflict(String message) {
    return new BusinessException(Kind.CONFLICT, message);
  }
}

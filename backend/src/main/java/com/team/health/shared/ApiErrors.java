package com.team.health.shared;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.DataAccessException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.server.ResponseStatusException;

@RestControllerAdvice
public class ApiErrors {
  public static ResponseStatusException badRequest(String message) {
    return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
  }

  public static ResponseStatusException missing() {
    return new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy dữ liệu.");
  }

  public static ResponseStatusException conflict(String message) {
    return new ResponseStatusException(HttpStatus.CONFLICT, message);
  }

  @ExceptionHandler(DataAccessException.class)
  ProblemDetail databaseError(DataAccessException error) {
    Throwable cause = error.getMostSpecificCause();
    String detail = cause.getMessage();
    if (error instanceof DataIntegrityViolationException || (detail != null &&
        (detail.startsWith("ERROR: L1:") || detail.startsWith("ERROR: L2:") ||
         detail.startsWith("ERROR: L4:")))) {
      return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT,
          "Dữ liệu không còn hợp lệ. Vui lòng kiểm tra và thử lại.");
    }
    return ProblemDetail.forStatusAndDetail(HttpStatus.SERVICE_UNAVAILABLE,
        "Tạm thời không thể truy cập dữ liệu.");
  }
}

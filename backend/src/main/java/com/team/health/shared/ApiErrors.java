package com.team.health.shared;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.DataAccessException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice
public class ApiErrors {
  @ExceptionHandler(BusinessException.class)
  ProblemDetail businessError(BusinessException error) {
    HttpStatus status = switch (error.kind()) {
      case INVALID -> HttpStatus.BAD_REQUEST;
      case UNAUTHENTICATED -> HttpStatus.UNAUTHORIZED;
      case FORBIDDEN -> HttpStatus.FORBIDDEN;
      case MISSING -> HttpStatus.NOT_FOUND;
      case CONFLICT -> HttpStatus.CONFLICT;
      case UNAVAILABLE -> HttpStatus.SERVICE_UNAVAILABLE;
    };
    return ProblemDetail.forStatusAndDetail(status, error.getMessage());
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

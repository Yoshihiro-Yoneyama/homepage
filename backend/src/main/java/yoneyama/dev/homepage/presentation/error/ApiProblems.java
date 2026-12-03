package yoneyama.dev.homepage.presentation.error;

import java.util.List;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;

final class ApiProblems {

  private ApiProblems() {
  }

  static ResponseEntity<ProblemDetail> response(ApiError error) {
    return ResponseEntity.status(error.status()).body(problem(error));
  }

  static ResponseEntity<ProblemDetail> response(ApiError error, List<InvalidField> invalidFields) {
    return ResponseEntity.status(error.status()).body(problem(error, invalidFields));
  }

  static ProblemDetail problem(ApiError error, List<InvalidField> invalidFields) {
    ProblemDetail problem = problem(error);
    problem.setProperty("errors", invalidFields);
    return problem;
  }

  static ProblemDetail problem(ApiError error) {
    ProblemDetail problem = ProblemDetail.forStatus(error.status());
    problem.setProperty("code", error.name());
    return problem;
  }

  static ApiError fallbackFor(int status) {
    return switch (status) {
      case 400 -> ApiError.BAD_REQUEST;
      case 401 -> ApiError.AUTHENTICATION_REQUIRED;
      case 403 -> ApiError.ACCESS_DENIED;
      case 404 -> ApiError.NOT_FOUND;
      case 405 -> ApiError.METHOD_NOT_ALLOWED;
      case 415 -> ApiError.UNSUPPORTED_MEDIA_TYPE;
      default -> status < 500 ? ApiError.BAD_REQUEST : ApiError.INTERNAL_ERROR;
    };
  }
}

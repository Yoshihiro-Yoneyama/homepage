package yoneyama.dev.homepage.presentation.error;

import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import yoneyama.dev.homepage.application.error.UseCaseFailureKind;

public enum ApiError {
  VALIDATION_FAILED(HttpStatus.BAD_REQUEST),
  MALFORMED_REQUEST(HttpStatus.BAD_REQUEST),
  BAD_REQUEST(HttpStatus.BAD_REQUEST),
  AUTHENTICATION_REQUIRED(HttpStatus.UNAUTHORIZED),
  LOGIN_FAILED(HttpStatus.UNAUTHORIZED),
  CSRF_TOKEN_INVALID(HttpStatus.FORBIDDEN),
  ACCESS_DENIED(HttpStatus.FORBIDDEN),
  NOT_FOUND(HttpStatus.NOT_FOUND),
  POST_NOT_FOUND(HttpStatus.NOT_FOUND),
  PROFILE_NOT_FOUND(HttpStatus.NOT_FOUND),
  PUBLISHER_NOT_FOUND(HttpStatus.NOT_FOUND),
  METHOD_NOT_ALLOWED(HttpStatus.METHOD_NOT_ALLOWED),
  UNSUPPORTED_MEDIA_TYPE(HttpStatus.UNSUPPORTED_MEDIA_TYPE),
  POST_SLUG_DUPLICATED(HttpStatus.CONFLICT),
  POST_SLUG_LOCKED(HttpStatus.CONFLICT),
  POST_NOT_PUBLISHED(HttpStatus.CONFLICT),
  POST_DELETED(HttpStatus.CONFLICT),
  VERSION_CONFLICT(HttpStatus.PRECONDITION_FAILED),
  PRECONDITION_REQUIRED(HttpStatus.PRECONDITION_REQUIRED),
  TOO_MANY_REQUESTS(HttpStatus.TOO_MANY_REQUESTS),
  READ_MODEL_LAGGING(HttpStatus.SERVICE_UNAVAILABLE),
  READ_MODEL_HALTED(HttpStatus.SERVICE_UNAVAILABLE),
  IMAGE_FORMAT_UNSUPPORTED(HttpStatus.UNSUPPORTED_MEDIA_TYPE),
  IMAGE_UNREADABLE(HttpStatus.UNPROCESSABLE_CONTENT),
  IMAGE_TOO_LARGE(HttpStatus.CONTENT_TOO_LARGE),
  UPLOAD_TOO_LARGE(HttpStatus.CONTENT_TOO_LARGE),
  INTERNAL_ERROR(HttpStatus.INTERNAL_SERVER_ERROR);

  private final HttpStatus status;

  ApiError(HttpStatus status) {
    this.status = status;
  }

  public HttpStatus status() {
    return status;
  }

  public ResponseEntity<Object> response() {
    return response(List.of());
  }

  public ResponseEntity<Object> response(List<InvalidField> invalidFields) {
    return ResponseEntity.status(status).body(problem(invalidFields));
  }

  public ProblemDetail problem() {
    return problem(List.of());
  }

  private ProblemDetail problem(List<InvalidField> invalidFields) {
    ProblemDetail problem = ProblemDetail.forStatus(status);
    problem.setProperty("code", name());
    if (!invalidFields.isEmpty()) {
      problem.setProperty("errors", invalidFields);
    }
    return problem;
  }

  public static ApiError from(UseCaseFailureKind kind) {
    return switch (kind) {
      case VALUE_INVALID -> VALIDATION_FAILED;
      case POST_NOT_FOUND -> POST_NOT_FOUND;
      case PROFILE_NOT_FOUND -> PROFILE_NOT_FOUND;
      case PUBLISHER_NOT_FOUND -> PUBLISHER_NOT_FOUND;
      case POST_SLUG_DUPLICATED -> POST_SLUG_DUPLICATED;
      case POST_SLUG_LOCKED -> POST_SLUG_LOCKED;
      case POST_NOT_PUBLISHED -> POST_NOT_PUBLISHED;
      case POST_DELETED -> POST_DELETED;
      case VERSION_CONFLICT -> VERSION_CONFLICT;
      case READ_MODEL_LAGGING -> READ_MODEL_LAGGING;
      case READ_MODEL_HALTED -> READ_MODEL_HALTED;
      case IMAGE_FORMAT_UNSUPPORTED -> IMAGE_FORMAT_UNSUPPORTED;
      case IMAGE_UNREADABLE -> IMAGE_UNREADABLE;
      case IMAGE_TOO_LARGE -> IMAGE_TOO_LARGE;
    };
  }

  public static ApiError fallbackFor(HttpStatusCode status) {
    return switch (status.value()) {
      case 400 -> BAD_REQUEST;
      case 401 -> AUTHENTICATION_REQUIRED;
      case 403 -> ACCESS_DENIED;
      case 404 -> NOT_FOUND;
      case 405 -> METHOD_NOT_ALLOWED;
      case 413 -> UPLOAD_TOO_LARGE;
      case 415 -> UNSUPPORTED_MEDIA_TYPE;
      case 429 -> TOO_MANY_REQUESTS;
      default -> status.is4xxClientError() ? BAD_REQUEST : INTERNAL_ERROR;
    };
  }
}

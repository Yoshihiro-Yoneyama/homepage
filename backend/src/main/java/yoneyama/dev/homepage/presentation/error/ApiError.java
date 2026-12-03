package yoneyama.dev.homepage.presentation.error;

import org.springframework.http.HttpStatus;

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
  METHOD_NOT_ALLOWED(HttpStatus.METHOD_NOT_ALLOWED),
  UNSUPPORTED_MEDIA_TYPE(HttpStatus.UNSUPPORTED_MEDIA_TYPE),
  POST_SLUG_DUPLICATED(HttpStatus.CONFLICT),
  POST_SLUG_LOCKED(HttpStatus.CONFLICT),
  POST_NOT_PUBLISHED(HttpStatus.CONFLICT),
  POST_DELETED(HttpStatus.CONFLICT),
  VERSION_CONFLICT(HttpStatus.CONFLICT),
  INTERNAL_ERROR(HttpStatus.INTERNAL_SERVER_ERROR);

  private final HttpStatus status;

  ApiError(HttpStatus status) {
    this.status = status;
  }

  public HttpStatus status() {
    return status;
  }
}

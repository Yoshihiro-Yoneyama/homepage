package yoneyama.dev.homepage.presentation.error;

import jakarta.validation.constraints.NotNull;
import java.util.List;
import java.util.Objects;
import lombok.extern.slf4j.Slf4j;
import org.jspecify.annotations.Nullable;
import org.springframework.beans.TypeMismatchException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.AuthenticationTrustResolver;
import org.springframework.security.authentication.AuthenticationTrustResolverImpl;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.csrf.CsrfException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.method.annotation.HandlerMethodValidationException;
import org.springframework.web.multipart.support.MissingServletRequestPartException;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;
import yoneyama.dev.homepage.application.error.UseCaseFailure;
import yoneyama.dev.homepage.application.error.UseCaseFailures;

@Slf4j
@RestControllerAdvice
public class ApiExceptionHandler extends ResponseEntityExceptionHandler {

  private static final AuthenticationTrustResolver TRUST_RESOLVER =
      new AuthenticationTrustResolverImpl();

  @ExceptionHandler(AuthenticationException.class)
  ResponseEntity<Object> authenticationRequired() {
    return ApiError.AUTHENTICATION_REQUIRED.response();
  }

  @ExceptionHandler(AccessDeniedException.class)
  ResponseEntity<Object> accessDenied(AccessDeniedException exception) {
    if (!TRUST_RESOLVER.isAuthenticated(SecurityContextHolder.getContext().getAuthentication())) {
      return ApiError.AUTHENTICATION_REQUIRED.response();
    }
    return exception instanceof CsrfException
        ? ApiError.CSRF_TOKEN_INVALID.response()
        : ApiError.ACCESS_DENIED.response();
  }

  @ExceptionHandler(ApiException.class)
  ResponseEntity<Object> apiException(ApiException exception) {
    return exception.error().response(exception.invalidFields());
  }

  @ExceptionHandler(Exception.class)
  ResponseEntity<Object> other(Exception exception) {
    return UseCaseFailures.classify(exception)
        .map(failure -> ApiError.from(failure.kind()).response(invalidFields(failure)))
        .orElseGet(() -> {
          log.error("予期しないエラー", exception);
          return ApiError.INTERNAL_ERROR.response();
        });
  }

  @Override
  protected ResponseEntity<Object> handleMethodArgumentNotValid(
      MethodArgumentNotValidException exception,
      HttpHeaders headers,
      HttpStatusCode status,
      WebRequest request) {
    return ApiError.VALIDATION_FAILED.response(
        exception.getBindingResult().getFieldErrors().stream()
            .map(ApiExceptionHandler::toInvalidField)
            .toList());
  }

  @Override
  protected ResponseEntity<Object> handleHandlerMethodValidationException(
      HandlerMethodValidationException exception,
      HttpHeaders headers,
      HttpStatusCode status,
      WebRequest request) {
    return ApiError.VALIDATION_FAILED.response(
        exception.getParameterValidationResults().stream()
            .map(result ->
                new InvalidField(
                    Objects.requireNonNullElse(result.getMethodParameter().getParameterName(), ""),
                    InvalidField.INVALID))
            .toList());
  }

  @Override
  protected ResponseEntity<Object> handleHttpMessageNotReadable(
      HttpMessageNotReadableException exception,
      HttpHeaders headers,
      HttpStatusCode status,
      WebRequest request) {
    return ApiError.MALFORMED_REQUEST.response();
  }

  @Override
  protected ResponseEntity<Object> handleMissingServletRequestParameter(
      MissingServletRequestParameterException exception,
      HttpHeaders headers,
      HttpStatusCode status,
      WebRequest request) {
    return ApiError.VALIDATION_FAILED.response(
        List.of(new InvalidField(exception.getParameterName(), InvalidField.REQUIRED)));
  }

  @Override
  protected ResponseEntity<Object> handleMissingServletRequestPart(
      MissingServletRequestPartException exception,
      HttpHeaders headers,
      HttpStatusCode status,
      WebRequest request) {
    return ApiError.VALIDATION_FAILED.response(
        List.of(new InvalidField(exception.getRequestPartName(), InvalidField.REQUIRED)));
  }

  @Override
  protected ResponseEntity<Object> handleTypeMismatch(
      TypeMismatchException exception,
      HttpHeaders headers,
      HttpStatusCode status,
      WebRequest request) {
    String field = exception.getPropertyName() != null ? exception.getPropertyName() : "";
    return ApiError.VALIDATION_FAILED.response(
        List.of(new InvalidField(field, InvalidField.INVALID)));
  }

  @Override
  protected ResponseEntity<Object> handleExceptionInternal(
      Exception exception,
      @Nullable Object body,
      HttpHeaders headers,
      HttpStatusCode statusCode,
      WebRequest request) {
    return ResponseEntity.status(statusCode)
        .headers(headers)
        .body(ApiError.fallbackFor(statusCode).problem());
  }

  private static List<InvalidField> invalidFields(UseCaseFailure failure) {
    return failure
        .field()
        .map(field -> List.of(new InvalidField(field, InvalidField.INVALID)))
        .orElse(List.of());
  }

  private static InvalidField toInvalidField(FieldError error) {
    boolean missing = NotNull.class.getSimpleName().equals(error.getCode());
    return new InvalidField(
        error.getField(), missing ? InvalidField.REQUIRED : InvalidField.INVALID);
  }
}

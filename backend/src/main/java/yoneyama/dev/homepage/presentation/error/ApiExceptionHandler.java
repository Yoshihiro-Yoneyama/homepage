package yoneyama.dev.homepage.presentation.error;

import jakarta.validation.constraints.NotNull;
import java.util.List;
import lombok.extern.slf4j.Slf4j;
import org.jspecify.annotations.Nullable;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.web.csrf.CsrfException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;
import yoneyama.dev.homepage.application.error.UseCaseFailure;
import yoneyama.dev.homepage.application.error.UseCaseFailures;

@Slf4j
@RestControllerAdvice
public class ApiExceptionHandler extends ResponseEntityExceptionHandler {

  @ExceptionHandler(AuthenticationException.class)
  ResponseEntity<ProblemDetail> authenticationRequired() {
    return ApiProblems.response(ApiError.AUTHENTICATION_REQUIRED);
  }

  @ExceptionHandler(AccessDeniedException.class)
  ResponseEntity<ProblemDetail> accessDenied(AccessDeniedException exception) {
    return ApiProblems.response(exception instanceof CsrfException ? ApiError.CSRF_TOKEN_INVALID : ApiError.ACCESS_DENIED);
  }

  @ExceptionHandler(ApiException.class)
  ResponseEntity<ProblemDetail> apiException(ApiException exception) {
    return ApiProblems.response(exception.error());
  }

  @ExceptionHandler(Exception.class)
  ResponseEntity<ProblemDetail> other(Exception exception) {
    return UseCaseFailures.classify(exception)
        .map(ApiExceptionHandler::toResponse)
        .orElseGet(() -> {
          log.error("予期しないエラー", exception);
          return ApiProblems.response(ApiError.INTERNAL_ERROR);
        });
  }

  @Override
  protected @Nullable ResponseEntity<Object> handleMethodArgumentNotValid(MethodArgumentNotValidException exception,
      HttpHeaders headers, HttpStatusCode status, WebRequest request) {
    List<InvalidField> invalidFields = exception.getBindingResult().getFieldErrors().stream()
        .map(ApiExceptionHandler::toInvalidField)
        .toList();
    return ResponseEntity.status(ApiError.VALIDATION_FAILED.status()).body(ApiProblems.problem(ApiError.VALIDATION_FAILED, invalidFields));
  }

  @Override
  protected @Nullable ResponseEntity<Object> handleHttpMessageNotReadable(HttpMessageNotReadableException exception,
      HttpHeaders headers, HttpStatusCode status, WebRequest request) {
    return ResponseEntity.status(ApiError.MALFORMED_REQUEST.status()).body(ApiProblems.problem(ApiError.MALFORMED_REQUEST));
  }

  @Override
  protected @Nullable ResponseEntity<Object> handleExceptionInternal(Exception exception, @Nullable Object body,
      HttpHeaders headers, HttpStatusCode statusCode, WebRequest request) {
    ProblemDetail problem = ApiProblems.problem(ApiProblems.fallbackFor(statusCode.value()));
    return ResponseEntity.status(statusCode).headers(headers).body(problem);
  }

  private static ResponseEntity<ProblemDetail> toResponse(UseCaseFailure failure) {
    return switch (failure.kind()) {
      case VALUE_INVALID -> ApiProblems.response(ApiError.VALIDATION_FAILED,
          failure.field().map(field -> List.of(new InvalidField(field, InvalidField.INVALID))).orElse(List.of()));
      case POST_SLUG_DUPLICATED -> ApiProblems.response(ApiError.POST_SLUG_DUPLICATED);
      case POST_SLUG_LOCKED -> ApiProblems.response(ApiError.POST_SLUG_LOCKED);
      case POST_NOT_PUBLISHED -> ApiProblems.response(ApiError.POST_NOT_PUBLISHED);
      case POST_DELETED -> ApiProblems.response(ApiError.POST_DELETED);
      case VERSION_CONFLICT -> ApiProblems.response(ApiError.VERSION_CONFLICT);
    };
  }

  private static InvalidField toInvalidField(FieldError error) {
    boolean missing = NotNull.class.getSimpleName().equals(error.getCode());
    return new InvalidField(error.getField(), missing ? InvalidField.REQUIRED : InvalidField.INVALID);
  }
}

package yoneyama.dev.homepage.presentation.error;

import java.util.List;

public class ApiException extends RuntimeException {

  private final ApiError error;
  private final List<InvalidField> invalidFields;

  public ApiException(ApiError error) {
    this(error, List.of());
  }

  public ApiException(ApiError error, List<InvalidField> invalidFields) {
    super(error.name());
    this.error = error;
    this.invalidFields = List.copyOf(invalidFields);
  }

  public ApiError error() {
    return error;
  }

  public List<InvalidField> invalidFields() {
    return invalidFields;
  }
}

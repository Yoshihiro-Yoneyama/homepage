package yoneyama.dev.homepage.application.error;

import java.util.Objects;
import java.util.Optional;

public record UseCaseFailure(UseCaseFailureKind kind, Optional<String> field) {

  public UseCaseFailure {
    Objects.requireNonNull(kind, "kind");
    Objects.requireNonNull(field, "field");
  }

  public static UseCaseFailure of(UseCaseFailureKind kind) {
    return new UseCaseFailure(kind, Optional.empty());
  }
}

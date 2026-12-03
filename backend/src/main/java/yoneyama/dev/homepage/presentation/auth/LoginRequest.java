package yoneyama.dev.homepage.presentation.auth;

import jakarta.validation.constraints.NotNull;
import org.jspecify.annotations.Nullable;

public record LoginRequest(@NotNull @Nullable String loginId, @NotNull @Nullable String password) {

  @Override
  public String toString() {
    return "LoginRequest[loginId=%s, password=****]".formatted(loginId);
  }
}

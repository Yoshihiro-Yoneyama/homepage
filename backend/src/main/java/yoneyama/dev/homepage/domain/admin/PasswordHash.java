package yoneyama.dev.homepage.domain.admin;

import java.util.Objects;

public record PasswordHash(String value) {

  public PasswordHash {
    Objects.requireNonNull(value, "value");
    if (value.isBlank()) {
      throw new IllegalArgumentException("パスワードのハッシュは空にできません");
    }
  }

  @Override
  public String toString() {
    return "PasswordHash[****]";
  }
}

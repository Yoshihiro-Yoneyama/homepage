package yoneyama.dev.homepage.domain.admin;

import java.util.Objects;
import yoneyama.dev.homepage.domain.InvalidValueException;

public record PasswordHash(String value) {

  public PasswordHash {
    Objects.requireNonNull(value, "value");
    if (value.isBlank()) {
      throw new InvalidValueException("passwordHash", "パスワードのハッシュは空にできません");
    }
  }

  @Override
  public String toString() {
    return "PasswordHash[****]";
  }
}

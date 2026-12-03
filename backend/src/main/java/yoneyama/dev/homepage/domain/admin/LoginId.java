package yoneyama.dev.homepage.domain.admin;

import java.util.Objects;

public record LoginId(String value) {

  private static final int MAX_LENGTH = 100;

  public LoginId {
    Objects.requireNonNull(value, "value");
    if (value.isBlank() || !value.strip().equals(value) || value.length() > MAX_LENGTH) {
      throw new IllegalArgumentException("ログイン ID は前後に空白のない 1〜100 文字にします");
    }
  }
}

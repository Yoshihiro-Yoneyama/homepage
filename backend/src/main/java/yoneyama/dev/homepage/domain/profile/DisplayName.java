package yoneyama.dev.homepage.domain.profile;

import java.util.Objects;
import yoneyama.dev.homepage.domain.InvalidValueException;

public record DisplayName(String value) {

  private static final int MAX_LENGTH = 50;

  public DisplayName {
    Objects.requireNonNull(value, "value");
    value = value.strip();
    if (value.isEmpty() || value.codePointCount(0, value.length()) > MAX_LENGTH) {
      throw new InvalidValueException("name", "名前は 1〜50 文字にします");
    }
  }
}

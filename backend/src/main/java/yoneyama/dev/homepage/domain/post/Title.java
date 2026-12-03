package yoneyama.dev.homepage.domain.post;

import java.util.Objects;
import yoneyama.dev.homepage.domain.InvalidValueException;

public record Title(String value) {

  private static final int MAX_LENGTH = 100;

  public Title {
    Objects.requireNonNull(value, "value");
    if (value.isBlank() || value.codePointCount(0, value.length()) > MAX_LENGTH) {
      throw new InvalidValueException("title", "タイトルは 1〜100 文字にします");
    }
  }
}

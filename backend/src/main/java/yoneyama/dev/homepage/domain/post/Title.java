package yoneyama.dev.homepage.domain.post;

import java.util.Objects;

public record Title(String value) {

  private static final int MAX_LENGTH = 100;

  public Title {
    Objects.requireNonNull(value, "value");
    if (value.isBlank() || value.codePointCount(0, value.length()) > MAX_LENGTH) {
      throw new IllegalArgumentException("タイトルは 1〜100 文字にします");
    }
  }
}

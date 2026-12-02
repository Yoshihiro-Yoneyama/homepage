package yoneyama.dev.homepage.domain.post;

import java.util.Locale;
import java.util.Objects;

public record Tag(String value) {

  private static final int MAX_LENGTH = 30;

  public Tag {
    Objects.requireNonNull(value, "value");
    value = value.strip().toLowerCase(Locale.ROOT);
    if (value.isEmpty() || value.codePointCount(0, value.length()) > MAX_LENGTH || value.codePoints().anyMatch(Character::isWhitespace)) {
      throw new IllegalArgumentException("タグは空白を含まない 1〜30 文字にします");
    }
  }
}

package yoneyama.dev.homepage.domain.publisher;

import java.util.Objects;
import yoneyama.dev.homepage.domain.InvalidValueException;

public record LegalName(String value) {

  private static final int MAX_LENGTH = 100;

  public LegalName {
    Objects.requireNonNull(value, "value");
    value = value.strip();
    if (value.isEmpty() || value.codePointCount(0, value.length()) > MAX_LENGTH) {
      throw new InvalidValueException("name", "氏名は 1〜100 文字にします");
    }
  }
}

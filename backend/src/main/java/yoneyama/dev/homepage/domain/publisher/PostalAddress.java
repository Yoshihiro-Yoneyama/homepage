package yoneyama.dev.homepage.domain.publisher;

import java.util.Objects;
import yoneyama.dev.homepage.domain.InvalidValueException;

public record PostalAddress(String value) {

  private static final int MAX_LENGTH = 300;

  public PostalAddress {
    Objects.requireNonNull(value, "value");
    value = value.strip();
    if (value.isEmpty() || value.codePointCount(0, value.length()) > MAX_LENGTH) {
      throw new InvalidValueException("address", "住所は 1〜300 文字にします");
    }
  }
}

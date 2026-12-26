package yoneyama.dev.homepage.domain.publisher;

import java.util.Objects;
import java.util.regex.Pattern;
import yoneyama.dev.homepage.domain.InvalidValueException;

public record PhoneNumber(String value) {

  private static final Pattern INTERNATIONAL = Pattern.compile("\\+[1-9][0-9 ]{5,23}[0-9]");

  public PhoneNumber {
    Objects.requireNonNull(value, "value");
    value = value.strip();
    if (!INTERNATIONAL.matcher(value).matches()) {
      throw new InvalidValueException("phone", "電話番号は + と国番号で始まる、数字と空白だけの形にします");
    }
  }
}

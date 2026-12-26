package yoneyama.dev.homepage.domain.publisher;

import java.util.Objects;
import java.util.regex.Pattern;
import yoneyama.dev.homepage.domain.InvalidValueException;

public record PhoneNumber(String value) {

  private static final Pattern INTERNATIONAL = Pattern.compile("\\+[1-9][0-9 ]*[0-9]");
  private static final int MIN_DIGITS = 8;
  private static final int MAX_DIGITS = 15;

  public PhoneNumber {
    Objects.requireNonNull(value, "value");
    value = value.strip();
    if (!INTERNATIONAL.matcher(value).matches() || !hasValidDigitCount(value)) {
      throw new InvalidValueException("phone", "電話番号は + と国番号で始め、空白を除いて 8〜15 桁の数字にします");
    }
  }

  private static boolean hasValidDigitCount(String value) {
    long digits = value.chars().filter(Character::isDigit).count();
    return digits >= MIN_DIGITS && digits <= MAX_DIGITS;
  }
}

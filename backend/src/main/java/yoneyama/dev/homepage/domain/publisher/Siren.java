package yoneyama.dev.homepage.domain.publisher;

import java.util.Objects;
import java.util.regex.Pattern;
import java.util.stream.IntStream;
import yoneyama.dev.homepage.domain.InvalidValueException;

public record Siren(String value) {

  private static final Pattern NINE_DIGITS = Pattern.compile("[0-9]{9}");

  public Siren {
    Objects.requireNonNull(value, "value");
    value = value.replaceAll("\\s", "");
    if (!NINE_DIGITS.matcher(value).matches() || !hasValidCheckDigit(value)) {
      throw new InvalidValueException("siren", "SIREN は検査用の数字が合う 9 桁の数字にします");
    }
  }

  private static boolean hasValidCheckDigit(String digits) {
    int sum =
        IntStream.range(0, digits.length())
            .map(index -> weighted(Character.digit(digits.charAt(index), 10), index))
            .sum();
    return sum % 10 == 0;
  }

  private static int weighted(int digit, int index) {
    int weight = index % 2 == 0 ? digit : digit * 2;
    return weight > 9 ? weight - 9 : weight;
  }
}

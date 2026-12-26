package yoneyama.dev.homepage.domain.publisher;

import java.util.Locale;
import java.util.Objects;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import yoneyama.dev.homepage.domain.InvalidValueException;

public record VatNumber(String value) {

  private static final Pattern FRENCH = Pattern.compile("FR([0-9]{2})([0-9]{9})");

  public VatNumber {
    Objects.requireNonNull(value, "value");
    value = value.replaceAll("\\s", "").toUpperCase(Locale.ROOT);
    Matcher matcher = FRENCH.matcher(value);
    if (!matcher.matches() || !hasValidKey(matcher.group(1), matcher.group(2))) {
      throw new InvalidValueException("vatNumber", "TVA 番号は FR、SIREN から計算した 2 桁、SIREN の順に並べます");
    }
  }

  public boolean belongsTo(Siren siren) {
    return value.endsWith(siren.value());
  }

  private static boolean hasValidKey(String key, String siren) {
    return Integer.parseInt(key) == (12 + 3 * (Long.parseLong(siren) % 97)) % 97;
  }
}

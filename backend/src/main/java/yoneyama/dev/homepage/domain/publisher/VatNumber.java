package yoneyama.dev.homepage.domain.publisher;

import java.util.Locale;
import java.util.Objects;
import java.util.regex.Pattern;
import yoneyama.dev.homepage.domain.InvalidValueException;

public record VatNumber(String value) {

  private static final Pattern FRENCH = Pattern.compile("FR[0-9A-Z]{2}[0-9]{9}");

  public VatNumber {
    Objects.requireNonNull(value, "value");
    value = value.replaceAll("\\s", "").toUpperCase(Locale.ROOT);
    if (!FRENCH.matcher(value).matches()) {
      throw new InvalidValueException("vatNumber", "TVA 番号は FR、2 文字、SIREN の順に並べます");
    }
  }

  public boolean belongsTo(Siren siren) {
    return value.endsWith(siren.value());
  }
}

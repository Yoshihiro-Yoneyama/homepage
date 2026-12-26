package yoneyama.dev.homepage.domain.publisher;

import java.util.Objects;
import java.util.regex.Pattern;
import yoneyama.dev.homepage.domain.InvalidValueException;

public record EmailAddress(String value) {

  private static final Pattern FORMAT =
      Pattern.compile("[A-Za-z0-9._+-]+@[A-Za-z0-9-]+(\\.[A-Za-z0-9-]+)+");
  private static final int MAX_LENGTH = 254;

  public EmailAddress {
    Objects.requireNonNull(value, "value");
    value = value.strip();
    if (value.length() > MAX_LENGTH || !FORMAT.matcher(value).matches()) {
      throw new InvalidValueException("email", "メールアドレスの形式が正しくありません");
    }
  }
}

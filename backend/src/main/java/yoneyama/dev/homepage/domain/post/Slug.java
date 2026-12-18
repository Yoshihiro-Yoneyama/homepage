package yoneyama.dev.homepage.domain.post;

import java.util.Objects;
import java.util.regex.Pattern;
import yoneyama.dev.homepage.domain.InvalidValueException;

public record Slug(String value) {

  private static final Pattern FORMAT = Pattern.compile("[a-z0-9]+(-[a-z0-9]+)*");
  private static final int MIN_LENGTH = 3;
  private static final int MAX_LENGTH = 50;

  public Slug {
    Objects.requireNonNull(value, "value");
    if (value.length() < MIN_LENGTH
        || value.length() > MAX_LENGTH
        || !FORMAT.matcher(value).matches()) {
      throw new InvalidValueException("slug", "slug は英小文字と数字をハイフンでつないだ 3〜50 文字にします");
    }
  }
}

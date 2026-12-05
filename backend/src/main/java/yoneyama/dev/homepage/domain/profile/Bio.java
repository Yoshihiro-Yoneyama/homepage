package yoneyama.dev.homepage.domain.profile;

import java.util.Objects;
import yoneyama.dev.homepage.domain.InvalidValueException;

public record Bio(String markdown) {

  private static final int MAX_LENGTH = 5_000;

  public Bio {
    Objects.requireNonNull(markdown, "markdown");
    if (markdown.codePointCount(0, markdown.length()) > MAX_LENGTH) {
      throw new InvalidValueException("bio", "自己紹介は 5000 文字までにします");
    }
  }
}

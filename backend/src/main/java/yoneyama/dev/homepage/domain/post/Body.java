package yoneyama.dev.homepage.domain.post;

import java.util.Objects;
import yoneyama.dev.homepage.domain.InvalidValueException;

public record Body(String markdown) {

  private static final int MAX_LENGTH = 100_000;

  public Body {
    Objects.requireNonNull(markdown, "markdown");
    if (markdown.isBlank() || markdown.codePointCount(0, markdown.length()) > MAX_LENGTH) {
      throw new InvalidValueException("body", "本文は 1〜100,000 文字にします");
    }
  }
}

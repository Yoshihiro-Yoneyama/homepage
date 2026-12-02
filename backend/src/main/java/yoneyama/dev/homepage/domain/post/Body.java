package yoneyama.dev.homepage.domain.post;

import java.util.Objects;

public record Body(String markdown) {

  private static final int MAX_LENGTH = 100_000;

  public Body {
    Objects.requireNonNull(markdown, "markdown");
    if (markdown.isBlank() || markdown.codePointCount(0, markdown.length()) > MAX_LENGTH) {
      throw new IllegalArgumentException("本文は 1〜100,000 文字にします");
    }
  }
}

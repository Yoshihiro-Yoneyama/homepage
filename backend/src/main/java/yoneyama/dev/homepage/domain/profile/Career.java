package yoneyama.dev.homepage.domain.profile;

import java.util.List;
import java.util.Objects;
import yoneyama.dev.homepage.domain.InvalidValueException;

public record Career(List<CareerEntry> entries) {

  private static final int MAX_COUNT = 30;

  public Career {
    entries = List.copyOf(Objects.requireNonNull(entries, "entries"));
    if (entries.size() > MAX_COUNT) {
      throw new InvalidValueException("career", "経歴は 30 件までにします");
    }
  }
}

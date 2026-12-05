package yoneyama.dev.homepage.domain.profile;

import java.util.List;
import java.util.Objects;
import yoneyama.dev.homepage.domain.InvalidValueException;

public record ProfileLinks(List<ProfileLink> values) {

  private static final int MAX_COUNT = 10;

  public ProfileLinks {
    values = List.copyOf(Objects.requireNonNull(values, "values"));
    if (values.size() > MAX_COUNT) {
      throw new InvalidValueException("links", "リンクは 10 個までにします");
    }
  }
}

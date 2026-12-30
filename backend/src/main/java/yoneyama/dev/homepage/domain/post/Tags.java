package yoneyama.dev.homepage.domain.post;

import java.util.List;
import java.util.Objects;
import yoneyama.dev.homepage.domain.InvalidValueException;

public record Tags(List<Tag> values) {

  private static final int MAX_COUNT = 5;

  public Tags {
    values = List.copyOf(Objects.requireNonNull(values, "values"));
    if (values.size() > MAX_COUNT) {
      throw new InvalidValueException("tags", "タグは 1 記事に 5 個までにします");
    }
    if (values.stream().map(Tag::key).distinct().count() != values.size()) {
      throw new InvalidValueException("tags", "同じタグは重複して付けられません");
    }
  }
}

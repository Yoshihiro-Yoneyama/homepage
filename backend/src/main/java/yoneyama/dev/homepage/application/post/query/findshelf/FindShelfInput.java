package yoneyama.dev.homepage.application.post.query.findshelf;

import java.util.Objects;
import java.util.Optional;

public record FindShelfInput(Optional<Integer> number, Optional<String> tag) {

  public FindShelfInput {
    Objects.requireNonNull(number, "number");
    Objects.requireNonNull(tag, "tag");
  }
}

package yoneyama.dev.homepage.application.post.query.listpublishedposts;

import java.util.Objects;
import java.util.Optional;

public record ListPublishedPostsInput(Optional<String> cursor, Optional<String> tag) {

  public ListPublishedPostsInput {
    Objects.requireNonNull(cursor, "cursor");
    Objects.requireNonNull(tag, "tag");
  }
}

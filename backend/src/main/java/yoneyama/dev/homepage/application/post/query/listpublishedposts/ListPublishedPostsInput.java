package yoneyama.dev.homepage.application.post.query.listpublishedposts;

import java.util.Objects;
import java.util.Optional;

public record ListPublishedPostsInput(int page, Optional<String> tag) {

  public ListPublishedPostsInput {
    Objects.requireNonNull(tag, "tag");
  }
}

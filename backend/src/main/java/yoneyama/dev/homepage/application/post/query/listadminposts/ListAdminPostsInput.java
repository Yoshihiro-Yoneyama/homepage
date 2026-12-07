package yoneyama.dev.homepage.application.post.query.listadminposts;

import java.util.Objects;
import java.util.Optional;

public record ListAdminPostsInput(Optional<String> cursor, long minPosition) {

  public ListAdminPostsInput {
    Objects.requireNonNull(cursor, "cursor");
  }
}

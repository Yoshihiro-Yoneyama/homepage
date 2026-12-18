package yoneyama.dev.homepage.application.post.query.listadminposts;

import java.util.List;
import java.util.Objects;
import java.util.Optional;
import yoneyama.dev.homepage.application.post.query.AdminPostSummary;
import yoneyama.dev.homepage.application.post.query.ReadModelStatus;

public record ListAdminPostsOutput(
    List<AdminPostSummary> posts, Optional<String> nextCursor, ReadModelStatus readModelStatus) {

  public ListAdminPostsOutput {
    posts = List.copyOf(Objects.requireNonNull(posts, "posts"));
    Objects.requireNonNull(nextCursor, "nextCursor");
    Objects.requireNonNull(readModelStatus, "readModelStatus");
  }
}

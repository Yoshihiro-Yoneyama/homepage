package yoneyama.dev.homepage.application.post.query.listpublishedposts;

import java.util.List;
import java.util.Objects;
import java.util.Optional;
import yoneyama.dev.homepage.application.post.query.PublishedPostSummary;

public record ListPublishedPostsOutput(
    List<PublishedPostSummary> posts, Optional<String> nextCursor) {

  public ListPublishedPostsOutput {
    posts = List.copyOf(Objects.requireNonNull(posts, "posts"));
    Objects.requireNonNull(nextCursor, "nextCursor");
  }
}

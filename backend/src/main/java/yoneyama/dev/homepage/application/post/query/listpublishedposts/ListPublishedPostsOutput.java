package yoneyama.dev.homepage.application.post.query.listpublishedposts;

import java.util.List;
import java.util.Objects;
import yoneyama.dev.homepage.application.post.query.PublishedPostSummary;

public record ListPublishedPostsOutput(List<PublishedPostSummary> posts, boolean hasNext) {

  public ListPublishedPostsOutput {
    posts = List.copyOf(Objects.requireNonNull(posts, "posts"));
  }
}

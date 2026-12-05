package yoneyama.dev.homepage.application.post.query.listadminposts;

import java.util.List;
import java.util.Objects;
import yoneyama.dev.homepage.application.post.query.AdminPostSummary;
import yoneyama.dev.homepage.application.post.query.ReadModelStatus;

public record ListAdminPostsOutput(List<AdminPostSummary> posts, boolean hasNext, ReadModelStatus readModelStatus) {

  public ListAdminPostsOutput {
    posts = List.copyOf(Objects.requireNonNull(posts, "posts"));
    Objects.requireNonNull(readModelStatus, "readModelStatus");
  }
}

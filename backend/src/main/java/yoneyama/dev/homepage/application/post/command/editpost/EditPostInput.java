package yoneyama.dev.homepage.application.post.command.editpost;

import java.util.List;
import java.util.Objects;

public record EditPostInput(
    String postId, int expectedVersion, String slug, String title, String body, List<String> tags) {

  public EditPostInput {
    Objects.requireNonNull(postId, "postId");
    Objects.requireNonNull(slug, "slug");
    Objects.requireNonNull(title, "title");
    Objects.requireNonNull(body, "body");
    tags = List.copyOf(Objects.requireNonNull(tags, "tags"));
  }
}

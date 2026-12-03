package yoneyama.dev.homepage.application.post.command.unpublishpost;

import java.util.Objects;

public record UnpublishPostInput(String postId, int expectedVersion) {

  public UnpublishPostInput {
    Objects.requireNonNull(postId, "postId");
  }
}

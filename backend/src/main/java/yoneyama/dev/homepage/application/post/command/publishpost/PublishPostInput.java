package yoneyama.dev.homepage.application.post.command.publishpost;

import java.util.Objects;

public record PublishPostInput(String postId, int expectedVersion) {

  public PublishPostInput {
    Objects.requireNonNull(postId, "postId");
  }
}

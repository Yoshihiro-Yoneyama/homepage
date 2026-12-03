package yoneyama.dev.homepage.application.post.command.deletepost;

import java.util.Objects;

public record DeletePostInput(String postId, int expectedVersion) {

  public DeletePostInput {
    Objects.requireNonNull(postId, "postId");
  }
}

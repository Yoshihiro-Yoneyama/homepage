package yoneyama.dev.homepage.application.post.query.findadminpost;

import java.util.Objects;

public record FindAdminPostInput(String postId, long minPosition) {

  public FindAdminPostInput {
    Objects.requireNonNull(postId, "postId");
  }
}

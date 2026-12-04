package yoneyama.dev.homepage.application.post.projection.haltpostprojection;

import java.util.Objects;

public record HaltPostProjectionInput(String failure) {

  public HaltPostProjectionInput {
    Objects.requireNonNull(failure, "failure");
  }
}

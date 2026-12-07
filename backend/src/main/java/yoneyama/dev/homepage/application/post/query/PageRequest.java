package yoneyama.dev.homepage.application.post.query;

import java.util.Objects;
import java.util.Optional;

public record PageRequest<C>(Optional<C> after, int limit) {

  public PageRequest {
    Objects.requireNonNull(after, "after");
    if (limit < 1) {
      throw new IllegalArgumentException("limit は 1 以上にします");
    }
  }
}

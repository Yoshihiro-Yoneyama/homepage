package yoneyama.dev.homepage.application.post.projection;

import java.util.Objects;
import yoneyama.dev.homepage.domain.post.PostEvent;

public record StoredPostEvent(long position, int version, PostEvent event) {

  public StoredPostEvent {
    Objects.requireNonNull(event, "event");
    if (position <= 0 || version <= 0) {
      throw new IllegalArgumentException("position と version は 1 以上にします");
    }
  }
}

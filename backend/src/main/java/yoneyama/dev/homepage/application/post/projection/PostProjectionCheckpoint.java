package yoneyama.dev.homepage.application.post.projection;

import java.time.Instant;
import java.util.OptionalLong;

public interface PostProjectionCheckpoint {

  OptionalLong readIfRunnable();

  OptionalLong lockIfRunnable();

  void advanceTo(long position);

  void halt(Instant failedAt, String failure);

  boolean resume();

  boolean isBuilt();

  void markBuilt(Instant builtAt);
}

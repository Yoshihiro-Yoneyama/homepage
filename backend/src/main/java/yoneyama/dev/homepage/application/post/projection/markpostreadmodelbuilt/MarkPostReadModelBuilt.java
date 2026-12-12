package yoneyama.dev.homepage.application.post.projection.markpostreadmodelbuilt;

import java.time.Clock;
import java.util.OptionalLong;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import yoneyama.dev.homepage.application.post.projection.PostEventStream;
import yoneyama.dev.homepage.application.post.projection.PostProjectionCheckpoint;

@Service
@RequiredArgsConstructor
public class MarkPostReadModelBuilt {

  private final PostProjectionCheckpoint checkpoint;
  private final PostEventStream eventStream;
  private final Clock clock;

  @Transactional
  public MarkPostReadModelBuiltOutput execute() {
    if (checkpoint.isBuilt()) {
      return new MarkPostReadModelBuiltOutput(false);
    }
    OptionalLong position = checkpoint.readIfRunnable();
    if (position.isEmpty() || eventStream.hasEventsAfter(position.getAsLong())) {
      return new MarkPostReadModelBuiltOutput(false);
    }
    checkpoint.markBuilt(clock.instant());
    return new MarkPostReadModelBuiltOutput(true);
  }
}

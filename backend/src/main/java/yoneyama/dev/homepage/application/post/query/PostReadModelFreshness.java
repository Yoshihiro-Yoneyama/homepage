package yoneyama.dev.homepage.application.post.query;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class PostReadModelFreshness {

  static final Duration WAIT_LIMIT = Duration.ofSeconds(1);
  private static final Duration RECHECK_INTERVAL = Duration.ofMillis(50);

  private final PostReadModels readModels;
  private final Clock clock;

  public ReadModelStatus check(long minPosition) {
    PostReadModelProgress progress = readModels.progress();
    if (progress.halted()) {
      return ReadModelStatus.HALTED;
    }
    return progress.position() >= minPosition ? ReadModelStatus.CAUGHT_UP : ReadModelStatus.LAGGING;
  }

  public ReadModelStatus awaitPosition(long minPosition) {
    Instant deadline = clock.instant().plus(WAIT_LIMIT);
    ReadModelStatus status = check(minPosition);
    while (status == ReadModelStatus.LAGGING && clock.instant().isBefore(deadline) && pause()) {
      status = check(minPosition);
    }
    return status;
  }

  private static boolean pause() {
    try {
      Thread.sleep(RECHECK_INTERVAL);
      return true;
    } catch (InterruptedException e) {
      Thread.currentThread().interrupt();
      return false;
    }
  }
}

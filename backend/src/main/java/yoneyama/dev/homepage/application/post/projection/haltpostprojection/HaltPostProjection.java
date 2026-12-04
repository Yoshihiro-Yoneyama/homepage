package yoneyama.dev.homepage.application.post.projection.haltpostprojection;

import java.time.Clock;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import yoneyama.dev.homepage.application.post.projection.PostProjectionCheckpoint;

@Service
@RequiredArgsConstructor
public class HaltPostProjection {

  private final PostProjectionCheckpoint checkpoint;
  private final Clock clock;

  @Transactional
  public void execute(HaltPostProjectionInput input) {
    checkpoint.halt(clock.instant(), input.failure());
  }
}

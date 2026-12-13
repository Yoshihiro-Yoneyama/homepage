package yoneyama.dev.homepage.application.post.projection.checkpostprojectionhalted;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import yoneyama.dev.homepage.application.post.projection.PostProjectionCheckpoint;

@Service
@RequiredArgsConstructor
public class CheckPostProjectionHalted {

  private final PostProjectionCheckpoint checkpoint;

  @Transactional(readOnly = true)
  public CheckPostProjectionHaltedOutput execute() {
    return new CheckPostProjectionHaltedOutput(checkpoint.readIfRunnable().isEmpty());
  }
}

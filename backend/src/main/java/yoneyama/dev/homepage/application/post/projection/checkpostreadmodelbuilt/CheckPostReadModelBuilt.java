package yoneyama.dev.homepage.application.post.projection.checkpostreadmodelbuilt;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import yoneyama.dev.homepage.application.post.projection.PostProjectionCheckpoint;

@Service
@RequiredArgsConstructor
public class CheckPostReadModelBuilt {

  private final PostProjectionCheckpoint checkpoint;

  @Transactional(readOnly = true)
  public CheckPostReadModelBuiltOutput execute() {
    return new CheckPostReadModelBuiltOutput(checkpoint.isBuilt());
  }
}

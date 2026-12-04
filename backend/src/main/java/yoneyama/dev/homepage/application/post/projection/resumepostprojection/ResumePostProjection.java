package yoneyama.dev.homepage.application.post.projection.resumepostprojection;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import yoneyama.dev.homepage.application.post.projection.PostProjectionCheckpoint;

@Service
@RequiredArgsConstructor
public class ResumePostProjection {

  private final PostProjectionCheckpoint checkpoint;

  @Transactional
  public ResumePostProjectionOutput execute() {
    return new ResumePostProjectionOutput(checkpoint.resume());
  }
}

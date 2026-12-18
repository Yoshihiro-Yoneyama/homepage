package yoneyama.dev.homepage.application.post.command.unpublishpost;

import java.time.Clock;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import yoneyama.dev.homepage.application.post.command.PostCommandExecutor;
import yoneyama.dev.homepage.application.post.command.PostCommandResult;

@Service
@RequiredArgsConstructor
public class UnpublishPost {

  private final PostCommandExecutor executor;
  private final Clock clock;

  @Transactional
  public UnpublishPostOutput execute(UnpublishPostInput input) {
    PostCommandResult result =
        executor.execute(
            input.postId(), input.expectedVersion(), post -> post.unpublish(clock.instant()));
    return new UnpublishPostOutput(input.postId(), result.version(), result.position());
  }
}

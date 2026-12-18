package yoneyama.dev.homepage.application.post.command.deletepost;

import java.time.Clock;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import yoneyama.dev.homepage.application.post.command.PostCommandExecutor;
import yoneyama.dev.homepage.application.post.command.PostCommandResult;

@Service
@RequiredArgsConstructor
public class DeletePost {

  private final PostCommandExecutor executor;
  private final Clock clock;

  @Transactional
  public DeletePostOutput execute(DeletePostInput input) {
    PostCommandResult result =
        executor.execute(
            input.postId(), input.expectedVersion(), post -> post.delete(clock.instant()));
    return new DeletePostOutput(input.postId(), result.version(), result.position());
  }
}

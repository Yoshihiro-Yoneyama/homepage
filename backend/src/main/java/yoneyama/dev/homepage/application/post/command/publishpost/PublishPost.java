package yoneyama.dev.homepage.application.post.command.publishpost;

import java.time.Clock;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import yoneyama.dev.homepage.application.post.command.PostCommandExecutor;

@Service
@RequiredArgsConstructor
public class PublishPost {

  private final PostCommandExecutor executor;
  private final Clock clock;

  @Transactional
  public PublishPostOutput execute(PublishPostInput input) {
    int version = executor.execute(input.postId(), input.expectedVersion(), post -> post.publish(clock.instant()));
    return new PublishPostOutput(input.postId(), version);
  }
}

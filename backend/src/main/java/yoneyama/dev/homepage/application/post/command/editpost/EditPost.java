package yoneyama.dev.homepage.application.post.command.editpost;

import java.time.Clock;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import yoneyama.dev.homepage.application.post.command.PostCommandExecutor;
import yoneyama.dev.homepage.application.post.command.PostCommandResult;
import yoneyama.dev.homepage.domain.post.Body;
import yoneyama.dev.homepage.domain.post.Slug;
import yoneyama.dev.homepage.domain.post.Tag;
import yoneyama.dev.homepage.domain.post.Tags;
import yoneyama.dev.homepage.domain.post.Title;

@Service
@RequiredArgsConstructor
public class EditPost {

  private final PostCommandExecutor executor;
  private final Clock clock;

  @Transactional
  public EditPostOutput execute(EditPostInput input) {
    Slug slug = new Slug(input.slug());
    Title title = new Title(input.title());
    Body body = new Body(input.body());
    Tags tags = new Tags(input.tags().stream().map(Tag::new).toList());
    PostCommandResult result =
        executor.execute(
            input.postId(),
            input.expectedVersion(),
            post -> post.edit(slug, title, body, tags, clock.instant()));
    return new EditPostOutput(input.postId(), result.version(), result.position());
  }
}

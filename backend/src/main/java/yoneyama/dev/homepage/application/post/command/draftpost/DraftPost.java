package yoneyama.dev.homepage.application.post.command.draftpost;

import java.time.Clock;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import yoneyama.dev.homepage.domain.Id;
import yoneyama.dev.homepage.domain.IdGenerator;
import yoneyama.dev.homepage.domain.post.Body;
import yoneyama.dev.homepage.domain.post.Post;
import yoneyama.dev.homepage.domain.post.PostRepository;
import yoneyama.dev.homepage.domain.post.Slug;
import yoneyama.dev.homepage.domain.post.Tag;
import yoneyama.dev.homepage.domain.post.Tags;
import yoneyama.dev.homepage.domain.post.Title;

@Service
@RequiredArgsConstructor
public class DraftPost {

  private final PostRepository repository;
  private final IdGenerator idGenerator;
  private final Clock clock;

  @Transactional
  public DraftPostOutput execute(DraftPostInput input) {
    Id<Post> id = idGenerator.generate();
    Tags tags = new Tags(input.tags().stream().map(Tag::new).toList());
    long position =
        repository.append(
            id,
            0,
            List.of(
                Post.draft(
                    id,
                    new Slug(input.slug()),
                    new Title(input.title()),
                    new Body(input.body()),
                    tags,
                    clock.instant())));
    return new DraftPostOutput(id.value().toString(), 1, position);
  }
}

package yoneyama.dev.homepage.application.post.command;

import java.util.List;
import java.util.function.Function;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import yoneyama.dev.homepage.application.post.PostNotFoundException;
import yoneyama.dev.homepage.domain.Id;
import yoneyama.dev.homepage.domain.InvalidValueException;
import yoneyama.dev.homepage.domain.post.Post;
import yoneyama.dev.homepage.domain.post.PostEvent;
import yoneyama.dev.homepage.domain.post.PostRepository;

@Component
@RequiredArgsConstructor
public class PostCommandExecutor {

  private final PostRepository repository;

  public PostCommandResult execute(
      String postId, int expectedVersion, Function<Post, List<PostEvent>> behavior) {
    Id<Post> id = parse(postId);
    Post post = repository.findById(id).orElseThrow(PostNotFoundException::new);
    List<PostEvent> events = behavior.apply(post);
    long position = repository.append(id, expectedVersion, events);
    return new PostCommandResult(post.version() + events.size(), position);
  }

  private static Id<Post> parse(String postId) {
    try {
      return Id.of(postId);
    } catch (InvalidValueException e) {
      throw new PostNotFoundException();
    }
  }
}

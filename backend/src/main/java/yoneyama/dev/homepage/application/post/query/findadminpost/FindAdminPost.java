package yoneyama.dev.homepage.application.post.query.findadminpost;

import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import yoneyama.dev.homepage.application.post.PostNotFoundException;
import yoneyama.dev.homepage.application.post.query.AdminPost;
import yoneyama.dev.homepage.application.post.query.PostReadModelFreshness;
import yoneyama.dev.homepage.application.post.query.PostReadModels;
import yoneyama.dev.homepage.application.post.query.ReadModelNotReadyException;
import yoneyama.dev.homepage.application.post.query.ReadModelStatus;
import yoneyama.dev.homepage.domain.Id;
import yoneyama.dev.homepage.domain.InvalidValueException;
import yoneyama.dev.homepage.domain.post.Post;

@Service
@RequiredArgsConstructor
public class FindAdminPost {

  private final PostReadModels readModels;
  private final PostReadModelFreshness freshness;

  public FindAdminPostOutput execute(FindAdminPostInput input) {
    Id<Post> id = parse(input.postId()).orElseThrow(PostNotFoundException::new);
    ReadModelStatus status = freshness.awaitPosition(input.minPosition());
    Optional<AdminPost> post = readModels.findById(id);
    if (post.isEmpty() && status != ReadModelStatus.CAUGHT_UP) {
      throw new ReadModelNotReadyException(status);
    }
    return new FindAdminPostOutput(post.orElseThrow(PostNotFoundException::new), status);
  }

  private static Optional<Id<Post>> parse(String postId) {
    try {
      return Optional.of(Id.of(postId));
    } catch (InvalidValueException e) {
      return Optional.empty();
    }
  }
}

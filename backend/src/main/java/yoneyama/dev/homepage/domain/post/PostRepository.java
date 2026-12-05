package yoneyama.dev.homepage.domain.post;

import java.util.List;
import java.util.Optional;
import yoneyama.dev.homepage.domain.Id;

public interface PostRepository {

  Optional<Post> findById(Id<Post> id);

  long append(Id<Post> id, int expectedVersion, List<PostEvent> events);
}

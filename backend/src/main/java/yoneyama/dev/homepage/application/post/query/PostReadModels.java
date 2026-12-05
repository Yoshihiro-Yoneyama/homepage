package yoneyama.dev.homepage.application.post.query;

import java.util.List;
import java.util.Optional;
import yoneyama.dev.homepage.domain.Id;
import yoneyama.dev.homepage.domain.post.Post;
import yoneyama.dev.homepage.domain.post.Slug;
import yoneyama.dev.homepage.domain.post.Tag;

public interface PostReadModels {

  List<PublishedPostSummary> listPublished(int offset, int limit);

  List<PublishedPostSummary> listPublishedByTag(Tag tag, int offset, int limit);

  Optional<PublishedPost> findPublished(Slug slug);

  List<AdminPostSummary> listAll(int offset, int limit);

  Optional<AdminPost> findById(Id<Post> id);

  PostReadModelProgress progress();
}

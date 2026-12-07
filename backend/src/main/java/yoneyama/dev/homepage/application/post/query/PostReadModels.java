package yoneyama.dev.homepage.application.post.query;

import java.util.List;
import java.util.Optional;
import yoneyama.dev.homepage.domain.Id;
import yoneyama.dev.homepage.domain.post.Post;
import yoneyama.dev.homepage.domain.post.Slug;
import yoneyama.dev.homepage.domain.post.Tag;

public interface PostReadModels {

  List<PublishedPostSummary> listPublished(PageRequest<PublishedPostCursor> request);

  List<PublishedPostSummary> listPublishedByTag(Tag tag, PageRequest<PublishedPostCursor> request);

  Optional<PublishedPost> findPublished(Slug slug);

  List<AdminPostSummary> listAll(PageRequest<AdminPostCursor> request);

  Optional<AdminPost> findById(Id<Post> id);

  PostReadModelProgress progress();
}

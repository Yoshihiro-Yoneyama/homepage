package yoneyama.dev.homepage.application.post.projection;

import java.time.Instant;
import yoneyama.dev.homepage.domain.Id;
import yoneyama.dev.homepage.domain.post.Body;
import yoneyama.dev.homepage.domain.post.Post;
import yoneyama.dev.homepage.domain.post.Slug;
import yoneyama.dev.homepage.domain.post.Tags;
import yoneyama.dev.homepage.domain.post.Title;

public interface PostReadModelWriter {

  void addDraft(
      Id<Post> id, int version, Slug slug, Title title, Body body, Tags tags, Instant draftedAt);

  void replaceContent(
      Id<Post> id, int version, Slug slug, Title title, Body body, Tags tags, Instant editedAt);

  void markPublished(Id<Post> id, int version, Instant publishedAt);

  void markUnpublished(Id<Post> id, int version);

  void remove(Id<Post> id, int version);
}

package yoneyama.dev.homepage.domain.post;

import java.time.Instant;
import java.util.Objects;
import yoneyama.dev.homepage.domain.Id;

public sealed interface PostEvent {

  Id<Post> postId();

  Instant occurredAt();

  record PostDrafted(
      Id<Post> postId, Slug slug, Title title, Body body, Tags tags, Instant occurredAt)
      implements PostEvent {
    public PostDrafted {
      Objects.requireNonNull(postId, "postId");
      Objects.requireNonNull(slug, "slug");
      Objects.requireNonNull(title, "title");
      Objects.requireNonNull(body, "body");
      Objects.requireNonNull(tags, "tags");
      Objects.requireNonNull(occurredAt, "occurredAt");
    }
  }

  record PostEdited(
      Id<Post> postId, Slug slug, Title title, Body body, Tags tags, Instant occurredAt)
      implements PostEvent {
    public PostEdited {
      Objects.requireNonNull(postId, "postId");
      Objects.requireNonNull(slug, "slug");
      Objects.requireNonNull(title, "title");
      Objects.requireNonNull(body, "body");
      Objects.requireNonNull(tags, "tags");
      Objects.requireNonNull(occurredAt, "occurredAt");
    }
  }

  record PostPublished(Id<Post> postId, Instant occurredAt) implements PostEvent {
    public PostPublished {
      Objects.requireNonNull(postId, "postId");
      Objects.requireNonNull(occurredAt, "occurredAt");
    }
  }

  record PostUnpublished(Id<Post> postId, Instant occurredAt) implements PostEvent {
    public PostUnpublished {
      Objects.requireNonNull(postId, "postId");
      Objects.requireNonNull(occurredAt, "occurredAt");
    }
  }

  record PostDeleted(Id<Post> postId, Instant occurredAt) implements PostEvent {
    public PostDeleted {
      Objects.requireNonNull(postId, "postId");
      Objects.requireNonNull(occurredAt, "occurredAt");
    }
  }
}

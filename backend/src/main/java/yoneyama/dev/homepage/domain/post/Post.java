package yoneyama.dev.homepage.domain.post;

import java.time.Instant;
import java.util.List;
import java.util.Objects;
import java.util.stream.Gatherers;
import yoneyama.dev.homepage.domain.Aggregate;
import yoneyama.dev.homepage.domain.Id;
import yoneyama.dev.homepage.domain.post.PostEvent.PostDeleted;
import yoneyama.dev.homepage.domain.post.PostEvent.PostDrafted;
import yoneyama.dev.homepage.domain.post.PostEvent.PostEdited;
import yoneyama.dev.homepage.domain.post.PostEvent.PostPublished;
import yoneyama.dev.homepage.domain.post.PostEvent.PostUnpublished;
import yoneyama.dev.homepage.domain.post.PostRuleViolationException.Reason;

public final class Post implements Aggregate {

  private final Id<Post> id;
  private final int version;
  private final PostStatus status;
  private final Slug slug;
  private final Title title;
  private final Body body;
  private final Tags tags;

  public Id<Post> id() {
    return id;
  }

  public int version() {
    return version;
  }

  public static PostDrafted draft(
      Id<Post> id, Slug slug, Title title, Body body, Tags tags, Instant now) {
    return new PostDrafted(id, slug, title, body, tags, now);
  }

  public static Post reconstitute(List<PostEvent> history) {
    if (history.isEmpty() || !(history.getFirst() instanceof PostDrafted draftedEvent)) {
      throw new IllegalArgumentException("最初のイベントは PostDrafted にします");
    }
    Post drafted =
        new Post(
            draftedEvent.postId(),
            1,
            PostStatus.DRAFT,
            draftedEvent.slug(),
            draftedEvent.title(),
            draftedEvent.body(),
            draftedEvent.tags());
    return history.stream()
        .skip(1)
        .gather(Gatherers.fold(() -> drafted, Post::apply))
        .findFirst()
        .orElseThrow();
  }

  public List<PostEvent> edit(Slug slug, Title title, Body body, Tags tags, Instant now) {
    return switch (status) {
      case DRAFT -> editEvents(slug, title, body, tags, now);
      case PUBLISHED, UNPUBLISHED -> {
        if (!slug.equals(this.slug)) {
          throw new PostRuleViolationException(Reason.SLUG_LOCKED, "公開したことのある記事の slug は変更できません");
        }
        yield editEvents(slug, title, body, tags, now);
      }
      case DELETED -> throw deleted();
    };
  }

  public List<PostEvent> publish(Instant now) {
    return switch (status) {
      case DRAFT, UNPUBLISHED -> List.of(new PostPublished(id, now));
      case PUBLISHED -> List.of();
      case DELETED -> throw deleted();
    };
  }

  public List<PostEvent> unpublish(Instant now) {
    return switch (status) {
      case PUBLISHED -> List.of(new PostUnpublished(id, now));
      case UNPUBLISHED -> List.of();
      case DRAFT -> throw new PostRuleViolationException(Reason.NOT_PUBLISHED, "下書きの記事は非公開にできません");
      case DELETED -> throw deleted();
    };
  }

  public List<PostEvent> delete(Instant now) {
    return switch (status) {
      case DRAFT, PUBLISHED, UNPUBLISHED -> List.of(new PostDeleted(id, now));
      case DELETED -> List.of();
    };
  }

  private Post apply(PostEvent event) {
    return switch (event) {
      case PostDrafted _ -> throw new IllegalArgumentException("PostDrafted は最初のイベントにだけ使えます");
      case PostEdited edited ->
          new Post(
              id, version + 1, status, edited.slug(), edited.title(), edited.body(), edited.tags());
      case PostPublished _ -> withStatus(PostStatus.PUBLISHED);
      case PostUnpublished _ -> withStatus(PostStatus.UNPUBLISHED);
      case PostDeleted _ -> withStatus(PostStatus.DELETED);
    };
  }

  private Post withStatus(PostStatus status) {
    return new Post(id, version + 1, status, slug, title, body, tags);
  }

  private List<PostEvent> editEvents(Slug slug, Title title, Body body, Tags tags, Instant now) {
    boolean unchanged =
        slug.equals(this.slug)
            && title.equals(this.title)
            && body.equals(this.body)
            && tags.equals(this.tags);
    return unchanged ? List.of() : List.of(new PostEdited(id, slug, title, body, tags, now));
  }

  private static PostRuleViolationException deleted() {
    return new PostRuleViolationException(Reason.DELETED, "削除した記事は操作できません");
  }

  private Post(
      Id<Post> id, int version, PostStatus status, Slug slug, Title title, Body body, Tags tags) {
    if (version < 1) {
      throw new IllegalArgumentException("version は 1 以上にします");
    }
    this.id = Objects.requireNonNull(id, "id");
    this.version = version;
    this.status = Objects.requireNonNull(status, "status");
    this.slug = Objects.requireNonNull(slug, "slug");
    this.title = Objects.requireNonNull(title, "title");
    this.body = Objects.requireNonNull(body, "body");
    this.tags = Objects.requireNonNull(tags, "tags");
  }
}

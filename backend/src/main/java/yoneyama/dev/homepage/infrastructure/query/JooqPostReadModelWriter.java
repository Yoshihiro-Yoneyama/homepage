package yoneyama.dev.homepage.infrastructure.query;

import static yoneyama.dev.homepage.jooq.homepage_query.Tables.POSTS_V2;

import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import lombok.RequiredArgsConstructor;
import org.jooq.Condition;
import org.jooq.DSLContext;
import org.jooq.impl.DSL;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import yoneyama.dev.homepage.application.post.projection.PostReadModelWriter;
import yoneyama.dev.homepage.domain.Id;
import yoneyama.dev.homepage.domain.post.Body;
import yoneyama.dev.homepage.domain.post.Post;
import yoneyama.dev.homepage.domain.post.PostStatus;
import yoneyama.dev.homepage.domain.post.Slug;
import yoneyama.dev.homepage.domain.post.Tag;
import yoneyama.dev.homepage.domain.post.Tags;
import yoneyama.dev.homepage.domain.post.Title;

@Component
@RequiredArgsConstructor
@Transactional(propagation = Propagation.MANDATORY)
public class JooqPostReadModelWriter implements PostReadModelWriter {

  private final DSLContext dsl;

  @Override
  public void addDraft(
      Id<Post> id, int version, Slug slug, Title title, Body body, Tags tags, Instant draftedAt) {
    dsl.insertInto(POSTS_V2)
        .set(POSTS_V2.ID, id.value())
        .set(POSTS_V2.VERSION, version)
        .set(POSTS_V2.STATUS, PostStatus.DRAFT.name())
        .set(POSTS_V2.SLUG, slug.value())
        .set(POSTS_V2.TITLE, title.value())
        .set(POSTS_V2.BODY, body.markdown())
        .set(POSTS_V2.TAGS, values(tags))
        .set(POSTS_V2.TAG_KEYS, keys(tags))
        .set(POSTS_V2.CREATED_AT, toOffset(draftedAt))
        .set(POSTS_V2.UPDATED_AT, toOffset(draftedAt))
        .execute();
  }

  @Override
  public void replaceContent(
      Id<Post> id, int version, Slug slug, Title title, Body body, Tags tags, Instant editedAt) {
    int updated =
        dsl.update(POSTS_V2)
            .set(POSTS_V2.VERSION, version)
            .set(POSTS_V2.SLUG, slug.value())
            .set(POSTS_V2.TITLE, title.value())
            .set(POSTS_V2.BODY, body.markdown())
            .set(POSTS_V2.TAGS, values(tags))
            .set(POSTS_V2.TAG_KEYS, keys(tags))
            .set(POSTS_V2.UPDATED_AT, toOffset(editedAt))
            .where(isPreviousVersion(id, version))
            .execute();
    requireOneRow(updated, id, version);
  }

  @Override
  public void markPublished(Id<Post> id, int version, Instant publishedAt) {
    int updated =
        dsl.update(POSTS_V2)
            .set(POSTS_V2.VERSION, version)
            .set(POSTS_V2.STATUS, PostStatus.PUBLISHED.name())
            .set(
                POSTS_V2.FIRST_PUBLISHED_AT,
                DSL.coalesce(POSTS_V2.FIRST_PUBLISHED_AT, toOffset(publishedAt)))
            .where(isPreviousVersion(id, version))
            .execute();
    requireOneRow(updated, id, version);
  }

  @Override
  public void markUnpublished(Id<Post> id, int version) {
    int updated =
        dsl.update(POSTS_V2)
            .set(POSTS_V2.VERSION, version)
            .set(POSTS_V2.STATUS, PostStatus.UNPUBLISHED.name())
            .where(isPreviousVersion(id, version))
            .execute();
    requireOneRow(updated, id, version);
  }

  @Override
  public void remove(Id<Post> id, int version) {
    int deleted = dsl.deleteFrom(POSTS_V2).where(isPreviousVersion(id, version)).execute();
    requireOneRow(deleted, id, version);
  }

  private static Condition isPreviousVersion(Id<Post> id, int version) {
    return POSTS_V2.ID.eq(id.value()).and(POSTS_V2.VERSION.eq(version - 1));
  }

  private static void requireOneRow(int count, Id<Post> id, int version) {
    if (count != 1) {
      throw new IllegalStateException(
          "記事 %s のバージョン %d の直前の行がリードモデルにありません".formatted(id.value(), version - 1));
    }
  }

  private static String[] values(Tags tags) {
    return tags.values().stream().map(Tag::value).toArray(String[]::new);
  }

  private static String[] keys(Tags tags) {
    return tags.values().stream().map(Tag::key).toArray(String[]::new);
  }

  private static OffsetDateTime toOffset(Instant instant) {
    return instant.atOffset(ZoneOffset.UTC);
  }
}

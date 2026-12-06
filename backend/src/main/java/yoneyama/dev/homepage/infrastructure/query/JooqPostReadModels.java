package yoneyama.dev.homepage.infrastructure.query;

import static yoneyama.dev.homepage.jooq.homepage_query.Tables.POSTS;
import static yoneyama.dev.homepage.jooq.homepage_query.Tables.PROJECTION_CHECKPOINTS;

import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.jooq.Condition;
import org.jooq.DSLContext;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;
import yoneyama.dev.homepage.application.post.query.AdminPost;
import yoneyama.dev.homepage.application.post.query.AdminPostSummary;
import yoneyama.dev.homepage.application.post.query.PostReadModelProgress;
import yoneyama.dev.homepage.application.post.query.PostReadModels;
import yoneyama.dev.homepage.application.post.query.PublishedPost;
import yoneyama.dev.homepage.application.post.query.PublishedPostSummary;
import yoneyama.dev.homepage.domain.Id;
import yoneyama.dev.homepage.domain.post.Post;
import yoneyama.dev.homepage.domain.post.PostStatus;
import yoneyama.dev.homepage.domain.post.Slug;
import yoneyama.dev.homepage.domain.post.Tag;
import yoneyama.dev.homepage.jooq.homepage_query.tables.records.PostsRecord;

@Component
@RequiredArgsConstructor
public class JooqPostReadModels implements PostReadModels {

  private static final Condition PUBLISHED = POSTS.STATUS.eq(PostStatus.PUBLISHED.name());

  private final DSLContext dsl;

  @Override
  public List<PublishedPostSummary> listPublished(int offset, int limit) {
    return listPublishedWhere(PUBLISHED, offset, limit);
  }

  @Override
  public List<PublishedPostSummary> listPublishedByTag(Tag tag, int offset, int limit) {
    return listPublishedWhere(PUBLISHED.and(POSTS.TAGS.contains(new String[] {tag.value()})), offset, limit);
  }

  @Override
  public Optional<PublishedPost> findPublished(Slug slug) {
    return dsl.selectFrom(POSTS)
        .where(PUBLISHED.and(POSTS.SLUG.eq(slug.value())))
        .fetchOptional(row -> new PublishedPost(row.getSlug(), row.getTitle(), row.getBody(), List.of(row.getTags()),
            requirePublishedAt(row.getFirstPublishedAt()), row.getUpdatedAt().toInstant()));
  }

  @Override
  public List<AdminPostSummary> listAll(int offset, int limit) {
    return dsl.selectFrom(POSTS)
        .orderBy(POSTS.UPDATED_AT.desc(), POSTS.ID.desc())
        .offset(offset)
        .limit(limit)
        .fetch(row -> new AdminPostSummary(row.getId().toString(), row.getVersion(), row.getStatus(), row.getSlug(), row.getTitle(),
            List.of(row.getTags()), row.getCreatedAt().toInstant(), row.getUpdatedAt().toInstant(), toOptionalInstant(row.getFirstPublishedAt())));
  }

  @Override
  public Optional<AdminPost> findById(Id<Post> id) {
    return dsl.selectFrom(POSTS)
        .where(POSTS.ID.eq(id.value()))
        .fetchOptional(row -> new AdminPost(row.getId().toString(), row.getVersion(), row.getStatus(), row.getSlug(), row.getTitle(),
            row.getBody(), List.of(row.getTags()), row.getCreatedAt().toInstant(), row.getUpdatedAt().toInstant(),
            toOptionalInstant(row.getFirstPublishedAt())));
  }

  @Override
  public PostReadModelProgress progress() {
    return dsl.selectFrom(PROJECTION_CHECKPOINTS)
        .where(PROJECTION_CHECKPOINTS.NAME.eq(JooqPostProjectionCheckpoint.NAME))
        .fetchSingle(row -> new PostReadModelProgress(row.getPosition(), row.getFailedAt() != null));
  }

  private List<PublishedPostSummary> listPublishedWhere(Condition condition, int offset, int limit) {
    return dsl.selectFrom(POSTS)
        .where(condition)
        .orderBy(POSTS.FIRST_PUBLISHED_AT.desc(), POSTS.ID.desc())
        .offset(offset)
        .limit(limit)
        .fetch(JooqPostReadModels::toPublishedSummary);
  }

  private static PublishedPostSummary toPublishedSummary(PostsRecord row) {
    return new PublishedPostSummary(row.getSlug(), row.getTitle(), List.of(row.getTags()),
        requirePublishedAt(row.getFirstPublishedAt()), row.getUpdatedAt().toInstant());
  }

  private static Instant requirePublishedAt(@Nullable OffsetDateTime publishedAt) {
    if (publishedAt == null) {
      throw new IllegalStateException("公開中の記事に最初の公開日時がありません");
    }
    return publishedAt.toInstant();
  }

  private static Optional<Instant> toOptionalInstant(@Nullable OffsetDateTime dateTime) {
    return Optional.ofNullable(dateTime).map(OffsetDateTime::toInstant);
  }
}

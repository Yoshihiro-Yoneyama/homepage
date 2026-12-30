package yoneyama.dev.homepage.infrastructure.query;

import static yoneyama.dev.homepage.jooq.homepage_query.Tables.POSTS_V2;
import static yoneyama.dev.homepage.jooq.homepage_query.Tables.PROJECTION_CHECKPOINTS;

import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.jooq.Condition;
import org.jooq.DSLContext;
import org.jooq.Field;
import org.jooq.impl.DSL;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;
import yoneyama.dev.homepage.application.post.query.AdminPost;
import yoneyama.dev.homepage.application.post.query.AdminPostCursor;
import yoneyama.dev.homepage.application.post.query.AdminPostSummary;
import yoneyama.dev.homepage.application.post.query.Book;
import yoneyama.dev.homepage.application.post.query.PageRequest;
import yoneyama.dev.homepage.application.post.query.PostReadModelProgress;
import yoneyama.dev.homepage.application.post.query.PostReadModels;
import yoneyama.dev.homepage.application.post.query.PublishedPost;
import yoneyama.dev.homepage.application.post.query.PublishedPostCursor;
import yoneyama.dev.homepage.application.post.query.PublishedPostSummary;
import yoneyama.dev.homepage.application.post.query.Shelf;
import yoneyama.dev.homepage.domain.Id;
import yoneyama.dev.homepage.domain.post.Post;
import yoneyama.dev.homepage.domain.post.PostStatus;
import yoneyama.dev.homepage.domain.post.Slug;
import yoneyama.dev.homepage.domain.post.Tag;
import yoneyama.dev.homepage.jooq.homepage_query.tables.records.PostsV2Record;

@Component
@RequiredArgsConstructor
public class JooqPostReadModels implements PostReadModels {

  private static final Condition PUBLISHED = POSTS_V2.STATUS.eq(PostStatus.PUBLISHED.name());

  private final DSLContext dsl;

  @Override
  public List<PublishedPostSummary> listPublished(PageRequest<PublishedPostCursor> request) {
    return listPublishedWhere(PUBLISHED, request);
  }

  @Override
  public List<PublishedPostSummary> listPublishedByTag(
      Tag tag, PageRequest<PublishedPostCursor> request) {
    return listPublishedWhere(publishedWith(tag), request);
  }

  @Override
  public Optional<PublishedPost> findPublished(Slug slug) {
    return dsl.selectFrom(POSTS_V2)
        .where(PUBLISHED.and(POSTS_V2.SLUG.eq(slug.value())))
        .fetchOptional(row ->
            new PublishedPost(
                row.getSlug(),
                row.getTitle(),
                row.getBody(),
                List.of(row.getTags()),
                requirePublishedAt(row.getFirstPublishedAt()),
                row.getUpdatedAt().toInstant()));
  }

  @Override
  public int countPublished() {
    return dsl.fetchCount(POSTS_V2, PUBLISHED);
  }

  @Override
  public int countPublishedByTag(Tag tag) {
    return dsl.fetchCount(POSTS_V2, publishedWith(tag));
  }

  @Override
  public List<Book> listBooks(Shelf shelf) {
    return listBooksWhere(PUBLISHED, shelf);
  }

  @Override
  public List<Book> listBooksByTag(Tag tag, Shelf shelf) {
    return listBooksWhere(publishedWith(tag), shelf);
  }

  @Override
  public List<String> listPublishedTags() {
    Field<String> value = DSL.field(DSL.name("tag", "value"), String.class);
    Field<String> key = DSL.field(DSL.name("tag", "key"), String.class);
    Field<String[]> valuesByNewest =
        DSL.arrayAgg(value).orderBy(POSTS_V2.FIRST_PUBLISHED_AT.desc(), POSTS_V2.SLUG.desc());
    return dsl.select(DSL.arrayGet(valuesByNewest, 1))
        .from(
            POSTS_V2,
            DSL.table("unnest({0}, {1})", POSTS_V2.TAGS, POSTS_V2.TAG_KEYS)
                .as("tag", "value", "key"))
        .where(PUBLISHED)
        .groupBy(key)
        .orderBy(DSL.count().desc(), key)
        .fetch(row -> row.value1());
  }

  @Override
  public List<AdminPostSummary> listAll(PageRequest<AdminPostCursor> request) {
    Condition after =
        request
            .after()
            .map(cursor ->
                DSL.row(POSTS_V2.UPDATED_AT, POSTS_V2.ID)
                    .lt(toOffset(cursor.updatedAt()), cursor.id().value()))
            .orElse(DSL.noCondition());
    return dsl.selectFrom(POSTS_V2)
        .where(after)
        .orderBy(POSTS_V2.UPDATED_AT.desc(), POSTS_V2.ID.desc())
        .limit(request.limit())
        .fetch(row ->
            new AdminPostSummary(
                row.getId().toString(),
                row.getVersion(),
                row.getStatus(),
                row.getSlug(),
                row.getTitle(),
                List.of(row.getTags()),
                row.getCreatedAt().toInstant(),
                row.getUpdatedAt().toInstant(),
                toOptionalInstant(row.getFirstPublishedAt())));
  }

  @Override
  public Optional<AdminPost> findById(Id<Post> id) {
    return dsl.selectFrom(POSTS_V2)
        .where(POSTS_V2.ID.eq(id.value()))
        .fetchOptional(row ->
            new AdminPost(
                row.getId().toString(),
                row.getVersion(),
                row.getStatus(),
                row.getSlug(),
                row.getTitle(),
                row.getBody(),
                List.of(row.getTags()),
                row.getCreatedAt().toInstant(),
                row.getUpdatedAt().toInstant(),
                toOptionalInstant(row.getFirstPublishedAt())));
  }

  @Override
  public PostReadModelProgress progress() {
    return dsl.selectFrom(PROJECTION_CHECKPOINTS)
        .where(PROJECTION_CHECKPOINTS.NAME.eq(JooqPostProjectionCheckpoint.NAME))
        .fetchSingle(
            row -> new PostReadModelProgress(row.getPosition(), row.getFailedAt() != null));
  }

  private List<PublishedPostSummary> listPublishedWhere(
      Condition condition, PageRequest<PublishedPostCursor> request) {
    Condition after =
        request
            .after()
            .map(cursor ->
                DSL.row(POSTS_V2.FIRST_PUBLISHED_AT, POSTS_V2.SLUG)
                    .lt(toOffset(cursor.firstPublishedAt()), cursor.slug().value()))
            .orElse(DSL.noCondition());
    return dsl.selectFrom(POSTS_V2)
        .where(condition.and(after))
        .orderBy(POSTS_V2.FIRST_PUBLISHED_AT.desc(), POSTS_V2.SLUG.desc())
        .limit(request.limit())
        .fetch(JooqPostReadModels::toPublishedSummary);
  }

  private List<Book> listBooksWhere(Condition condition, Shelf shelf) {
    return dsl.select(
            POSTS_V2.SLUG,
            POSTS_V2.TITLE,
            POSTS_V2.TAGS,
            POSTS_V2.FIRST_PUBLISHED_AT,
            DSL.charLength(POSTS_V2.BODY))
        .from(POSTS_V2)
        .where(condition)
        .orderBy(POSTS_V2.FIRST_PUBLISHED_AT.asc(), POSTS_V2.SLUG.asc())
        .limit(Shelf.SIZE)
        .offset(shelf.offset())
        .fetch(row ->
            new Book(
                row.value1(),
                row.value2(),
                List.of(row.value3()),
                requirePublishedAt(row.value4()),
                row.value5()));
  }

  private static Condition publishedWith(Tag tag) {
    return PUBLISHED.and(POSTS_V2.TAG_KEYS.contains(new String[] {tag.key()}));
  }

  private static PublishedPostSummary toPublishedSummary(PostsV2Record row) {
    return new PublishedPostSummary(
        row.getSlug(),
        row.getTitle(),
        List.of(row.getTags()),
        requirePublishedAt(row.getFirstPublishedAt()),
        row.getUpdatedAt().toInstant());
  }

  private static Instant requirePublishedAt(@Nullable OffsetDateTime publishedAt) {
    if (publishedAt == null) {
      throw new IllegalStateException("公開中の記事に最初の公開日時がありません");
    }
    return publishedAt.toInstant();
  }

  private static OffsetDateTime toOffset(Instant instant) {
    return instant.atOffset(ZoneOffset.UTC);
  }

  private static Optional<Instant> toOptionalInstant(@Nullable OffsetDateTime dateTime) {
    return Optional.ofNullable(dateTime).map(OffsetDateTime::toInstant);
  }
}

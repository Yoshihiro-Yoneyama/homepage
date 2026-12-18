package yoneyama.dev.homepage.infrastructure.command;

import static yoneyama.dev.homepage.jooq.homepage_command.Tables.EVENTS;
import static yoneyama.dev.homepage.jooq.homepage_command.Tables.POST_SLUGS;

import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.IntStream;
import lombok.RequiredArgsConstructor;
import org.jooq.DSLContext;
import org.jooq.impl.DSL;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import yoneyama.dev.homepage.domain.Id;
import yoneyama.dev.homepage.domain.VersionConflictException;
import yoneyama.dev.homepage.domain.post.DuplicateSlugException;
import yoneyama.dev.homepage.domain.post.Post;
import yoneyama.dev.homepage.domain.post.PostEvent;
import yoneyama.dev.homepage.domain.post.PostEvent.PostDeleted;
import yoneyama.dev.homepage.domain.post.PostEvent.PostDrafted;
import yoneyama.dev.homepage.domain.post.PostEvent.PostEdited;
import yoneyama.dev.homepage.domain.post.PostEvent.PostPublished;
import yoneyama.dev.homepage.domain.post.PostEvent.PostUnpublished;
import yoneyama.dev.homepage.domain.post.PostRepository;
import yoneyama.dev.homepage.domain.post.Slug;

@Repository
@RequiredArgsConstructor
public class JooqPostRepository implements PostRepository {

  static final String AGGREGATE_TYPE = "Post";
  static final long APPEND_LOCK_KEY = 1L;
  static final long NOTHING_APPENDED = 0L;

  private final DSLContext dsl;
  private final ApplicationEventPublisher eventPublisher;
  private final PostEventSerializer serializer = new PostEventSerializer();

  @Override
  public Optional<Post> findById(Id<Post> id) {
    List<PostEvent> history =
        dsl.selectFrom(EVENTS)
            .where(EVENTS.AGGREGATE_TYPE.eq(AGGREGATE_TYPE).and(EVENTS.AGGREGATE_ID.eq(id.value())))
            .orderBy(EVENTS.VERSION)
            .fetch(serializer::deserialize);
    return history.isEmpty() ? Optional.empty() : Optional.of(Post.reconstitute(history));
  }

  @Override
  @Transactional(propagation = Propagation.MANDATORY)
  public long append(Id<Post> id, int expectedVersion, List<PostEvent> events) {
    if (events.isEmpty()) {
      return NOTHING_APPENDED;
    }
    dsl.execute("select pg_advisory_xact_lock(?)", APPEND_LOCK_KEY);
    int currentVersion =
        dsl.select(DSL.coalesce(DSL.max(EVENTS.VERSION), 0))
            .from(EVENTS)
            .where(EVENTS.AGGREGATE_ID.eq(id.value()))
            .fetchSingle()
            .value1();
    if (currentVersion != expectedVersion) {
      throw new VersionConflictException(id, expectedVersion, currentVersion);
    }
    events.forEach(event -> registerSlug(id, event));
    long lastPosition =
        IntStream.range(0, events.size())
            .mapToLong(index -> insertEvent(id, expectedVersion + index + 1, events.get(index)))
            .max()
            .orElseThrow();
    eventPublisher.publishEvent(new PostEventsAppended());
    return lastPosition;
  }

  private void registerSlug(Id<Post> id, PostEvent event) {
    switch (event) {
      case PostDrafted drafted -> claimSlug(id, drafted.slug());
      case PostEdited edited -> claimSlug(id, edited.slug());
      case PostPublished _, PostUnpublished _, PostDeleted _ -> {}
    }
  }

  private void claimSlug(Id<Post> id, Slug slug) {
    Optional<UUID> owner =
        dsl.select(POST_SLUGS.POST_ID)
            .from(POST_SLUGS)
            .where(POST_SLUGS.SLUG.eq(slug.value()))
            .fetchOptional(POST_SLUGS.POST_ID);
    if (owner.filter(ownerId -> !ownerId.equals(id.value())).isPresent()) {
      throw new DuplicateSlugException(slug);
    }
    dsl.insertInto(POST_SLUGS)
        .set(POST_SLUGS.SLUG, slug.value())
        .set(POST_SLUGS.POST_ID, id.value())
        .onConflict(POST_SLUGS.POST_ID)
        .doUpdate()
        .set(POST_SLUGS.SLUG, slug.value())
        .execute();
  }

  private long insertEvent(Id<Post> id, int version, PostEvent event) {
    SerializedEvent serialized = serializer.serialize(event);
    return dsl.insertInto(EVENTS)
        .set(EVENTS.AGGREGATE_TYPE, AGGREGATE_TYPE)
        .set(EVENTS.AGGREGATE_ID, id.value())
        .set(EVENTS.VERSION, version)
        .set(EVENTS.EVENT_TYPE, serialized.type())
        .set(EVENTS.EVENT_VERSION, serialized.version())
        .set(EVENTS.PAYLOAD, serialized.payload())
        .set(EVENTS.OCCURRED_AT, event.occurredAt().atOffset(ZoneOffset.UTC))
        .returningResult(EVENTS.POSITION)
        .fetchSingle()
        .value1();
  }
}

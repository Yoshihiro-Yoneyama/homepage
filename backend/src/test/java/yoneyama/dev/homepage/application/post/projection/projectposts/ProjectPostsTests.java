package yoneyama.dev.homepage.application.post.projection.projectposts;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static yoneyama.dev.homepage.jooq.homepage_command.Tables.EVENTS;
import static yoneyama.dev.homepage.jooq.homepage_query.Tables.POSTS_V2;
import static yoneyama.dev.homepage.jooq.homepage_query.Tables.PROJECTION_CHECKPOINTS;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.stream.IntStream;
import java.util.stream.Stream;
import org.jooq.DSLContext;
import org.jooq.impl.DSL;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import yoneyama.dev.homepage.TestcontainersConfiguration;
import yoneyama.dev.homepage.application.post.projection.PostProjectionCheckpoint;
import yoneyama.dev.homepage.application.post.projection.haltpostprojection.HaltPostProjection;
import yoneyama.dev.homepage.application.post.projection.haltpostprojection.HaltPostProjectionInput;
import yoneyama.dev.homepage.domain.Id;
import yoneyama.dev.homepage.domain.IdGenerator;
import yoneyama.dev.homepage.domain.post.Body;
import yoneyama.dev.homepage.domain.post.Post;
import yoneyama.dev.homepage.domain.post.PostEvent;
import yoneyama.dev.homepage.domain.post.PostEvent.PostDeleted;
import yoneyama.dev.homepage.domain.post.PostEvent.PostEdited;
import yoneyama.dev.homepage.domain.post.PostEvent.PostPublished;
import yoneyama.dev.homepage.domain.post.PostEvent.PostUnpublished;
import yoneyama.dev.homepage.domain.post.PostRepository;
import yoneyama.dev.homepage.domain.post.Slug;
import yoneyama.dev.homepage.domain.post.Tag;
import yoneyama.dev.homepage.domain.post.Tags;
import yoneyama.dev.homepage.domain.post.Title;
import yoneyama.dev.homepage.jooq.homepage_query.tables.records.PostsV2Record;
import yoneyama.dev.homepage.jooq.homepage_query.tables.records.ProjectionCheckpointsRecord;

@SpringBootTest(properties = "homepage.projection.auto-run=false")
@Import(TestcontainersConfiguration.class)
class ProjectPostsTests {

  private static final Instant DRAFTED_AT = Instant.parse("2026-12-01T00:00:00Z");
  private static final Instant EDITED_AT = Instant.parse("2026-12-02T00:00:00Z");
  private static final Instant PUBLISHED_AT = Instant.parse("2026-12-03T00:00:00Z");
  private static final Instant REPUBLISHED_AT = Instant.parse("2026-12-05T00:00:00Z");

  @Autowired ProjectPosts projectPosts;

  @Autowired HaltPostProjection haltPostProjection;

  @Autowired PostProjectionCheckpoint checkpoint;

  @Autowired PostRepository repository;

  @Autowired IdGenerator idGenerator;

  @Autowired DSLContext dsl;

  @Autowired PlatformTransactionManager transactionManager;

  TransactionTemplate transaction;

  @BeforeEach
  void catchUp() {
    transaction = new TransactionTemplate(transactionManager);
    drain();
  }

  @AfterEach
  void resumeFromLatestEvent() {
    dsl.update(PROJECTION_CHECKPOINTS)
        .setNull(PROJECTION_CHECKPOINTS.FAILED_AT)
        .setNull(PROJECTION_CHECKPOINTS.FAILURE)
        .set(
            PROJECTION_CHECKPOINTS.POSITION,
            DSL.select(DSL.coalesce(DSL.max(EVENTS.POSITION), 0L)).from(EVENTS))
        .where(PROJECTION_CHECKPOINTS.NAME.eq("posts_v2"))
        .execute();
  }

  @Test
  void 下書きを作ると下書きの行ができる() {
    Id<Post> id = draftNew();

    drain();

    PostsV2Record row = row(id).orElseThrow();
    assertThat(row.getVersion()).isEqualTo(1);
    assertThat(row.getStatus()).isEqualTo("DRAFT");
    assertThat(row.getSlug()).isEqualTo(slugOf(id).value());
    assertThat(row.getTitle()).isEqualTo("はじめての記事");
    assertThat(row.getBody()).isEqualTo("# Hello");
    assertThat(row.getTags()).containsExactly("Java", "spring");
    assertThat(row.getTagKeys()).containsExactly("java", "spring");
    assertThat(row.getCreatedAt().toInstant()).isEqualTo(DRAFTED_AT);
    assertThat(row.getUpdatedAt().toInstant()).isEqualTo(DRAFTED_AT);
    assertThat(row.getFirstPublishedAt()).isNull();
  }

  @Test
  void 編集すると内容と更新日時とバージョンが変わる() {
    Id<Post> id = draftNew();
    Slug newSlug = new Slug("edited-" + id.value());
    append(
        id,
        1,
        new PostEdited(
            id,
            newSlug,
            new Title("改訂版"),
            new Body("# Revised"),
            new Tags(List.of(new Tag("Kotlin"))),
            EDITED_AT));

    drain();

    PostsV2Record row = row(id).orElseThrow();
    assertThat(row.getVersion()).isEqualTo(2);
    assertThat(row.getSlug()).isEqualTo(newSlug.value());
    assertThat(row.getTitle()).isEqualTo("改訂版");
    assertThat(row.getBody()).isEqualTo("# Revised");
    assertThat(row.getTags()).containsExactly("Kotlin");
    assertThat(row.getTagKeys()).containsExactly("kotlin");
    assertThat(row.getCreatedAt().toInstant()).isEqualTo(DRAFTED_AT);
    assertThat(row.getUpdatedAt().toInstant()).isEqualTo(EDITED_AT);
  }

  @Test
  void 公開を取り消して公開し直しても最初の公開日時を残す() {
    Id<Post> id = draftNew();
    append(
        id,
        1,
        new PostPublished(id, PUBLISHED_AT),
        new PostUnpublished(id, EDITED_AT),
        new PostPublished(id, REPUBLISHED_AT));

    drain();

    PostsV2Record row = row(id).orElseThrow();
    assertThat(row.getStatus()).isEqualTo("PUBLISHED");
    assertThat(row.getVersion()).isEqualTo(4);
    assertThat(row.getFirstPublishedAt().toInstant()).isEqualTo(PUBLISHED_AT);
  }

  @Test
  void 公開を取り消すと非公開になる() {
    Id<Post> id = draftNew();
    append(id, 1, new PostPublished(id, PUBLISHED_AT), new PostUnpublished(id, EDITED_AT));

    drain();

    PostsV2Record row = row(id).orElseThrow();
    assertThat(row.getStatus()).isEqualTo("UNPUBLISHED");
    assertThat(row.getVersion()).isEqualTo(3);
  }

  @Test
  void 削除すると行がなくなる() {
    Id<Post> id = draftNew();
    append(id, 1, new PostDeleted(id, EDITED_AT));

    drain();

    assertThat(row(id)).isEmpty();
  }

  @Test
  void 処理したイベントはもう一度実行しても適用しない() {
    Id<Post> id = draftNew();
    drain();
    long position = checkpointRow().getPosition();

    assertThat(projectPosts.execute()).isEqualTo(new ProjectPostsOutput(0, false));

    assertThat(checkpointRow().getPosition()).isEqualTo(position);
    assertThat(row(id).orElseThrow().getVersion()).isEqualTo(1);
  }

  @Test
  void 新しいイベントがなければチェックポイントの行をロックしない() {
    String lockerBefore = checkpointRowLocker();

    assertThat(projectPosts.execute()).isEqualTo(new ProjectPostsOutput(0, false));

    assertThat(checkpointRowLocker()).isEqualTo(lockerBefore);
  }

  @Test
  void 一度に処理するのは100件までで残りがあることを返す() {
    transaction.executeWithoutResult(status ->
        IntStream.rangeClosed(1, ProjectPosts.BATCH_SIZE + 1)
            .forEach(index -> {
              Id<Post> id = idGenerator.generate();
              repository.append(id, 0, List.of(drafted(id)));
            }));

    assertThat(projectPosts.execute())
        .isEqualTo(new ProjectPostsOutput(ProjectPosts.BATCH_SIZE, true));
    assertThat(projectPosts.execute()).isEqualTo(new ProjectPostsOutput(1, false));
  }

  @Test
  void ほかの実行がチェックポイントをロックしている間は何もしない() throws Exception {
    Id<Post> id = draftNew();
    CountDownLatch locked = new CountDownLatch(1);
    CountDownLatch release = new CountDownLatch(1);

    try (ExecutorService executor = Executors.newSingleThreadExecutor()) {
      Future<?> holder =
          executor.submit(() ->
              transaction.executeWithoutResult(status -> {
                checkpoint.lockIfRunnable();
                locked.countDown();
                await(release);
              }));
      assertThat(locked.await(10, TimeUnit.SECONDS)).isTrue();

      assertThat(projectPosts.execute()).isEqualTo(new ProjectPostsOutput(0, false));

      release.countDown();
      holder.get(10, TimeUnit.SECONDS);
    }

    assertThat(row(id)).isEmpty();
    drain();
    assertThat(row(id)).isPresent();
  }

  @Test
  void リードモデルとイベントが食い違うとロールバックしてチェックポイントを進めない() {
    Id<Post> id = draftNew();
    Id<Post> other = draftNew();
    drain();
    dsl.deleteFrom(POSTS_V2).where(POSTS_V2.ID.eq(id.value())).execute();
    long position = checkpointRow().getPosition();
    append(other, 1, new PostPublished(other, PUBLISHED_AT));
    append(id, 1, new PostPublished(id, PUBLISHED_AT));

    assertThatThrownBy(projectPosts::execute).isInstanceOf(IllegalStateException.class);

    assertThat(checkpointRow().getPosition()).isEqualTo(position);
    assertThat(row(other).orElseThrow().getStatus()).isEqualTo("DRAFT");
  }

  @Test
  void 止めたあとは新しいイベントがあっても処理しない() {
    haltPostProjection.execute(new HaltPostProjectionInput("java.lang.IllegalStateException"));
    Id<Post> id = draftNew();

    assertThat(projectPosts.execute()).isEqualTo(new ProjectPostsOutput(0, false));

    assertThat(row(id)).isEmpty();
    ProjectionCheckpointsRecord checkpointRow = checkpointRow();
    assertThat(checkpointRow.getFailedAt()).isNotNull();
    assertThat(checkpointRow.getFailure()).isEqualTo("java.lang.IllegalStateException");
  }

  @Test
  void 止めた記録は最初の失敗のまま上書きしない() {
    haltPostProjection.execute(new HaltPostProjectionInput("java.lang.IllegalStateException"));
    haltPostProjection.execute(new HaltPostProjectionInput("java.lang.IllegalArgumentException"));

    assertThat(checkpointRow().getFailure()).isEqualTo("java.lang.IllegalStateException");
  }

  private Id<Post> draftNew() {
    Id<Post> id = idGenerator.generate();
    append(id, 0, drafted(id));
    return id;
  }

  private static PostEvent drafted(Id<Post> id) {
    return Post.draft(
        id,
        slugOf(id),
        new Title("はじめての記事"),
        new Body("# Hello"),
        new Tags(List.of(new Tag("Java"), new Tag("spring"))),
        DRAFTED_AT);
  }

  private static Slug slugOf(Id<Post> id) {
    return new Slug("p-" + id.value());
  }

  private void append(Id<Post> id, int expectedVersion, PostEvent... events) {
    transaction.executeWithoutResult(
        status -> repository.append(id, expectedVersion, List.of(events)));
  }

  private void drain() {
    Stream.generate(projectPosts::execute).filter(output -> !output.hasMore()).findFirst();
  }

  private Optional<PostsV2Record> row(Id<Post> id) {
    return dsl.selectFrom(POSTS_V2).where(POSTS_V2.ID.eq(id.value())).fetchOptional();
  }

  private ProjectionCheckpointsRecord checkpointRow() {
    return dsl.selectFrom(PROJECTION_CHECKPOINTS)
        .where(PROJECTION_CHECKPOINTS.NAME.eq("posts_v2"))
        .fetchSingle();
  }

  private String checkpointRowLocker() {
    return dsl.resultQuery(
            "select xmax::text from homepage_query.projection_checkpoints where name = 'posts_v2'")
        .fetchSingle()
        .get(0, String.class);
  }

  private static void await(CountDownLatch latch) {
    try {
      latch.await(10, TimeUnit.SECONDS);
    } catch (InterruptedException e) {
      Thread.currentThread().interrupt();
      throw new IllegalStateException(e);
    }
  }
}

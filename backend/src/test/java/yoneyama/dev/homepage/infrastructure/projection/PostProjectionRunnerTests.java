package yoneyama.dev.homepage.infrastructure.projection;

import static org.assertj.core.api.Assertions.assertThat;
import static org.awaitility.Awaitility.await;
import static yoneyama.dev.homepage.jooq.homepage_command.Tables.EVENTS;
import static yoneyama.dev.homepage.jooq.homepage_query.Tables.POSTS_V2;
import static yoneyama.dev.homepage.jooq.homepage_query.Tables.PROJECTION_CHECKPOINTS;

import java.time.Duration;
import java.util.List;
import java.util.UUID;
import org.jooq.DSLContext;
import org.jooq.impl.DSL;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.DefaultApplicationArguments;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import yoneyama.dev.homepage.TestcontainersConfiguration;
import yoneyama.dev.homepage.application.post.command.draftpost.DraftPost;
import yoneyama.dev.homepage.application.post.command.draftpost.DraftPostInput;
import yoneyama.dev.homepage.application.post.command.publishpost.PublishPost;
import yoneyama.dev.homepage.application.post.command.publishpost.PublishPostInput;
import yoneyama.dev.homepage.application.post.projection.haltpostprojection.HaltPostProjection;
import yoneyama.dev.homepage.application.post.projection.haltpostprojection.HaltPostProjectionInput;
import yoneyama.dev.homepage.jooq.homepage_query.tables.records.ProjectionCheckpointsRecord;

@SpringBootTest
@Import(TestcontainersConfiguration.class)
class PostProjectionRunnerTests {

  private static final Duration TIMEOUT = Duration.ofSeconds(10);

  @Autowired DraftPost draftPost;

  @Autowired PublishPost publishPost;

  @Autowired HaltPostProjection haltPostProjection;

  @Autowired PostProjectionRunner runner;

  @Autowired DSLContext dsl;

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
  void コマンドがコミットされるとリードモデルに反映される() {
    UUID id = draft("runner-committed");

    await().atMost(TIMEOUT).until(() -> dsl.fetchExists(POSTS_V2, POSTS_V2.ID.eq(id)));
  }

  @Test
  void イベントを処理できなければプロジェクションを止めて失敗を記録する() {
    UUID id = draft("runner-failure");
    await().atMost(TIMEOUT).until(() -> dsl.fetchExists(POSTS_V2, POSTS_V2.ID.eq(id)));
    dsl.deleteFrom(POSTS_V2).where(POSTS_V2.ID.eq(id)).execute();

    publishPost.execute(new PublishPostInput(id.toString(), 1));

    await().atMost(TIMEOUT).until(() -> checkpointRow().getFailedAt() != null);
    assertThat(checkpointRow().getFailure()).isEqualTo(IllegalStateException.class.getName());
  }

  @Test
  void 起動すると止まっていたプロジェクションを再開して追いつく() {
    haltPostProjection.execute(new HaltPostProjectionInput("java.lang.IllegalStateException"));
    UUID id = draft("runner-resumed");

    runner.run(new DefaultApplicationArguments());

    await().atMost(TIMEOUT).until(() -> dsl.fetchExists(POSTS_V2, POSTS_V2.ID.eq(id)));
    assertThat(checkpointRow().getFailedAt()).isNull();
  }

  @Test
  void 起動して最新まで反映するとリードモデルを作り終えたと記録する() {
    dsl.update(PROJECTION_CHECKPOINTS)
        .setNull(PROJECTION_CHECKPOINTS.BUILT_AT)
        .where(PROJECTION_CHECKPOINTS.NAME.eq("posts_v2"))
        .execute();
    draft("runner-built");

    runner.run(new DefaultApplicationArguments());

    await().atMost(TIMEOUT).until(() -> checkpointRow().getBuiltAt() != null);
  }

  private UUID draft(String slug) {
    return UUID.fromString(
        draftPost.execute(new DraftPostInput(slug, "タイトル", "# Body", List.of())).postId());
  }

  private ProjectionCheckpointsRecord checkpointRow() {
    return dsl.selectFrom(PROJECTION_CHECKPOINTS)
        .where(PROJECTION_CHECKPOINTS.NAME.eq("posts_v2"))
        .fetchSingle();
  }
}

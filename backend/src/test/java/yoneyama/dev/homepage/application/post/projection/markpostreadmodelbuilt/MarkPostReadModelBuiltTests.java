package yoneyama.dev.homepage.application.post.projection.markpostreadmodelbuilt;

import static org.assertj.core.api.Assertions.assertThat;
import static yoneyama.dev.homepage.jooq.homepage_command.Tables.EVENTS;
import static yoneyama.dev.homepage.jooq.homepage_query.Tables.PROJECTION_CHECKPOINTS;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import org.jooq.DSLContext;
import org.jooq.impl.DSL;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import yoneyama.dev.homepage.TestcontainersConfiguration;
import yoneyama.dev.homepage.application.post.command.draftpost.DraftPost;
import yoneyama.dev.homepage.application.post.command.draftpost.DraftPostInput;

@SpringBootTest(properties = "homepage.projection.auto-run=false")
@Import(TestcontainersConfiguration.class)
class MarkPostReadModelBuiltTests {

  @Autowired MarkPostReadModelBuilt markPostReadModelBuilt;

  @Autowired DraftPost draftPost;

  @Autowired DSLContext dsl;

  @BeforeEach
  void notBuiltYet() {
    draftPost.execute(new DraftPostInput("built-" + System.nanoTime(), "タイトル", "本文", List.of()));
    dsl.update(PROJECTION_CHECKPOINTS)
        .setNull(PROJECTION_CHECKPOINTS.BUILT_AT)
        .setNull(PROJECTION_CHECKPOINTS.FAILED_AT)
        .setNull(PROJECTION_CHECKPOINTS.FAILURE)
        .where(PROJECTION_CHECKPOINTS.NAME.eq("posts_v2"))
        .execute();
  }

  @AfterEach
  void builtAndCaughtUp() {
    caughtUp();
    dsl.update(PROJECTION_CHECKPOINTS)
        .set(PROJECTION_CHECKPOINTS.BUILT_AT, OffsetDateTime.now())
        .setNull(PROJECTION_CHECKPOINTS.FAILED_AT)
        .setNull(PROJECTION_CHECKPOINTS.FAILURE)
        .where(PROJECTION_CHECKPOINTS.NAME.eq("posts_v2"))
        .execute();
  }

  @Test
  void 反映していないイベントが残っていれば作り終えたと記録しない() {
    dsl.update(PROJECTION_CHECKPOINTS)
        .set(PROJECTION_CHECKPOINTS.POSITION, 0L)
        .where(PROJECTION_CHECKPOINTS.NAME.eq("posts_v2"))
        .execute();

    assertThat(markPostReadModelBuilt.execute()).isEqualTo(new MarkPostReadModelBuiltOutput(false));
    assertThat(builtAt()).isEmpty();
  }

  @Test
  void 最新のイベントまで反映していれば一度だけ作り終えたと記録する() {
    caughtUp();

    assertThat(markPostReadModelBuilt.execute()).isEqualTo(new MarkPostReadModelBuiltOutput(true));
    Optional<OffsetDateTime> first = builtAt();
    assertThat(first).isPresent();
    assertThat(markPostReadModelBuilt.execute()).isEqualTo(new MarkPostReadModelBuiltOutput(false));
    assertThat(builtAt()).isEqualTo(first);
  }

  @Test
  void 投影が止まっていれば作り終えたと記録しない() {
    caughtUp();
    dsl.update(PROJECTION_CHECKPOINTS)
        .set(PROJECTION_CHECKPOINTS.FAILED_AT, OffsetDateTime.now())
        .set(PROJECTION_CHECKPOINTS.FAILURE, "java.lang.IllegalStateException")
        .where(PROJECTION_CHECKPOINTS.NAME.eq("posts_v2"))
        .execute();

    assertThat(markPostReadModelBuilt.execute()).isEqualTo(new MarkPostReadModelBuiltOutput(false));
    assertThat(builtAt()).isEmpty();
  }

  private void caughtUp() {
    dsl.update(PROJECTION_CHECKPOINTS)
        .set(
            PROJECTION_CHECKPOINTS.POSITION,
            DSL.select(DSL.coalesce(DSL.max(EVENTS.POSITION), 0L)).from(EVENTS))
        .where(PROJECTION_CHECKPOINTS.NAME.eq("posts_v2"))
        .execute();
  }

  private Optional<OffsetDateTime> builtAt() {
    return Optional.ofNullable(
        dsl.select(PROJECTION_CHECKPOINTS.BUILT_AT)
            .from(PROJECTION_CHECKPOINTS)
            .where(PROJECTION_CHECKPOINTS.NAME.eq("posts_v2"))
            .fetchSingle(PROJECTION_CHECKPOINTS.BUILT_AT));
  }
}

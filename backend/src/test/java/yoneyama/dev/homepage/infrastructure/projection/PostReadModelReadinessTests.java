package yoneyama.dev.homepage.infrastructure.projection;

import static org.assertj.core.api.Assertions.assertThat;
import static yoneyama.dev.homepage.jooq.homepage_query.Tables.PROJECTION_CHECKPOINTS;

import java.time.OffsetDateTime;
import org.jooq.DSLContext;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.health.contributor.Status;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import yoneyama.dev.homepage.TestcontainersConfiguration;
import yoneyama.dev.homepage.application.post.projection.checkpostreadmodelbuilt.CheckPostReadModelBuilt;

@SpringBootTest(properties = "homepage.projection.auto-run=false")
@Import(TestcontainersConfiguration.class)
class PostReadModelReadinessTests {

  @Autowired CheckPostReadModelBuilt checkPostReadModelBuilt;

  @Autowired DSLContext dsl;

  @AfterEach
  void built() {
    recordBuilt();
  }

  @Test
  void リードモデルを作り終えるまではリクエストを受けない() {
    clearBuilt();

    assertThat(new PostReadModelReadiness(checkPostReadModelBuilt).health().getStatus())
        .isEqualTo(Status.OUT_OF_SERVICE);
  }

  @Test
  void 一度作り終えたと読めたらその後は記録を読まずに受け続ける() {
    PostReadModelReadiness readiness = new PostReadModelReadiness(checkPostReadModelBuilt);
    recordBuilt();
    assertThat(readiness.health().getStatus()).isEqualTo(Status.UP);

    clearBuilt();

    assertThat(readiness.health().getStatus()).isEqualTo(Status.UP);
  }

  private void recordBuilt() {
    dsl.update(PROJECTION_CHECKPOINTS)
        .set(PROJECTION_CHECKPOINTS.BUILT_AT, OffsetDateTime.now())
        .where(PROJECTION_CHECKPOINTS.NAME.eq("posts_v2"))
        .execute();
  }

  private void clearBuilt() {
    dsl.update(PROJECTION_CHECKPOINTS)
        .setNull(PROJECTION_CHECKPOINTS.BUILT_AT)
        .where(PROJECTION_CHECKPOINTS.NAME.eq("posts_v2"))
        .execute();
  }
}

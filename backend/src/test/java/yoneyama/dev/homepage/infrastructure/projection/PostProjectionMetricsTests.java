package yoneyama.dev.homepage.infrastructure.projection;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertTimeoutPreemptively;
import static yoneyama.dev.homepage.jooq.homepage_query.Tables.PROJECTION_CHECKPOINTS;

import io.micrometer.core.instrument.MeterRegistry;
import java.time.Duration;
import java.time.OffsetDateTime;
import org.jooq.DSLContext;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import yoneyama.dev.homepage.TestcontainersConfiguration;

@SpringBootTest(
    properties = {"homepage.projection.auto-run=false", "homepage.projection.polling-interval=1h"})
@Import(TestcontainersConfiguration.class)
class PostProjectionMetricsTests {

  @Autowired MeterRegistry registry;

  @Autowired PostProjectionMetrics metrics;

  @Autowired DSLContext dsl;

  @AfterEach
  void resume() {
    dsl.update(PROJECTION_CHECKPOINTS)
        .setNull(PROJECTION_CHECKPOINTS.FAILED_AT)
        .setNull(PROJECTION_CHECKPOINTS.FAILURE)
        .where(PROJECTION_CHECKPOINTS.NAME.eq("posts_v2"))
        .execute();
  }

  @Test
  void 動いているあいだは0を出す() {
    metrics.refresh();

    assertThat(halted()).isEqualTo(0);
  }

  @Test
  void 止まったら次に確かめたときから1を出す() {
    dsl.update(PROJECTION_CHECKPOINTS)
        .set(PROJECTION_CHECKPOINTS.FAILED_AT, OffsetDateTime.now())
        .set(PROJECTION_CHECKPOINTS.FAILURE, "java.lang.IllegalStateException")
        .where(PROJECTION_CHECKPOINTS.NAME.eq("posts_v2"))
        .execute();

    metrics.refresh();

    assertThat(halted()).isEqualTo(1);
  }

  @Test
  void 読みに来られてもDBに問い合わせない() {
    metrics.refresh();
    dsl.update(PROJECTION_CHECKPOINTS)
        .set(PROJECTION_CHECKPOINTS.FAILED_AT, OffsetDateTime.now())
        .set(PROJECTION_CHECKPOINTS.FAILURE, "java.lang.IllegalStateException")
        .where(PROJECTION_CHECKPOINTS.NAME.eq("posts_v2"))
        .execute();

    assertThat(halted()).isEqualTo(0);
  }

  private double halted() {
    return assertTimeoutPreemptively(
        Duration.ofSeconds(1),
        () ->
            registry.get("homepage.projection.halted").tag("projection", "posts").gauge().value());
  }
}

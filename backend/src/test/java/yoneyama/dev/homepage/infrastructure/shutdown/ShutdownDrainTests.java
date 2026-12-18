package yoneyama.dev.homepage.infrastructure.shutdown;

import static org.assertj.core.api.Assertions.assertThat;
import static org.awaitility.Awaitility.await;
import static yoneyama.dev.homepage.jooq.homepage_query.Tables.PROJECTION_CHECKPOINTS;

import java.time.Duration;
import java.time.OffsetDateTime;
import java.util.concurrent.CompletableFuture;
import org.jooq.DSLContext;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.health.actuate.endpoint.HealthEndpoint;
import org.springframework.boot.health.contributor.Status;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.annotation.DirtiesContext;
import yoneyama.dev.homepage.TestcontainersConfiguration;

@SpringBootTest(
    properties = {"homepage.projection.auto-run=false", "homepage.shutdown.drain-delay=2s"})
@Import(TestcontainersConfiguration.class)
@DirtiesContext
class ShutdownDrainTests {

  @Autowired ShutdownDrain drain;

  @Autowired HealthEndpoint healthEndpoint;

  @Autowired DSLContext dsl;

  @Test
  void 止める合図を受けるとリクエストを受けないと答えてから待って止まる() {
    dsl.update(PROJECTION_CHECKPOINTS)
        .set(PROJECTION_CHECKPOINTS.BUILT_AT, OffsetDateTime.now())
        .where(
            PROJECTION_CHECKPOINTS
                .NAME
                .eq("posts_v2")
                .and(PROJECTION_CHECKPOINTS.BUILT_AT.isNull()))
        .execute();
    assertThat(healthEndpoint.health().getStatus()).isEqualTo(Status.UP);

    long startedAt = System.nanoTime();
    CompletableFuture<Void> stopping = CompletableFuture.runAsync(drain::stop);

    await()
        .atMost(Duration.ofSeconds(1))
        .until(() -> healthEndpoint.health().getStatus().equals(Status.OUT_OF_SERVICE));
    assertThat(drain.isRunning()).isTrue();
    stopping.join();
    assertThat(Duration.ofNanos(System.nanoTime() - startedAt))
        .isGreaterThanOrEqualTo(Duration.ofSeconds(2));
    assertThat(drain.isRunning()).isFalse();
  }
}

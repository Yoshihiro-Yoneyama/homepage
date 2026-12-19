package yoneyama.dev.homepage.infrastructure.projection;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertTimeoutPreemptively;

import io.micrometer.core.instrument.simple.SimpleMeterRegistry;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.List;
import java.util.OptionalLong;
import java.util.Queue;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.function.Supplier;
import org.junit.jupiter.api.Test;
import org.springframework.transaction.CannotCreateTransactionException;
import yoneyama.dev.homepage.application.post.projection.PostProjectionCheckpoint;
import yoneyama.dev.homepage.application.post.projection.checkpostprojectionhalted.CheckPostProjectionHalted;

class PostProjectionMetricsUnavailableDatabaseTests {

  private final SimpleMeterRegistry registry = new SimpleMeterRegistry();

  @Test
  void DBが答えないあいだも読みに来られたらすぐに前の値を返す() throws Exception {
    CountDownLatch databaseAnswers = new CountDownLatch(1);
    CountDownLatch queried = new CountDownLatch(1);
    PostProjectionMetrics metrics =
        bind(
            OptionalLong::empty,
            () -> {
              queried.countDown();
              await(databaseAnswers);
              return OptionalLong.of(1);
            });
    metrics.refresh();
    try (var executor = Executors.newSingleThreadExecutor()) {
      executor.submit(metrics::refresh);
      assertThat(queried.await(5, TimeUnit.SECONDS)).isTrue();

      assertThat(halted()).isEqualTo(1);

      databaseAnswers.countDown();
    }
    assertThat(halted()).isEqualTo(0);
  }

  @Test
  void DBに問い合わせられないときは前の値のまま出す() {
    PostProjectionMetrics metrics =
        bind(
            OptionalLong::empty,
            () -> {
              throw new CannotCreateTransactionException("database is unreachable");
            });
    metrics.refresh();

    metrics.refresh();

    assertThat(halted()).isEqualTo(1);
  }

  @SafeVarargs
  private PostProjectionMetrics bind(Supplier<OptionalLong>... answers) {
    Queue<Supplier<OptionalLong>> remaining = new ArrayDeque<>(List.of(answers));
    PostProjectionMetrics metrics =
        new PostProjectionMetrics(
            new CheckPostProjectionHalted(new FakeCheckpoint(() -> remaining.remove().get())));
    metrics.bindTo(registry);
    return metrics;
  }

  private double halted() {
    return assertTimeoutPreemptively(
        Duration.ofSeconds(1),
        () ->
            registry.get("homepage.projection.halted").tag("projection", "posts").gauge().value());
  }

  private static void await(CountDownLatch latch) {
    try {
      latch.await();
    } catch (InterruptedException e) {
      Thread.currentThread().interrupt();
      throw new IllegalStateException(e);
    }
  }

  private record FakeCheckpoint(Supplier<OptionalLong> answers)
      implements PostProjectionCheckpoint {

    @Override
    public OptionalLong readIfRunnable() {
      return answers.get();
    }

    @Override
    public OptionalLong lockIfRunnable() {
      throw new UnsupportedOperationException();
    }

    @Override
    public void advanceTo(long position) {
      throw new UnsupportedOperationException();
    }

    @Override
    public void halt(Instant failedAt, String failure) {
      throw new UnsupportedOperationException();
    }

    @Override
    public boolean resume() {
      throw new UnsupportedOperationException();
    }

    @Override
    public boolean isBuilt() {
      throw new UnsupportedOperationException();
    }

    @Override
    public void markBuilt(Instant builtAt) {
      throw new UnsupportedOperationException();
    }
  }
}

package yoneyama.dev.homepage.infrastructure.shutdown;

import static org.assertj.core.api.Assertions.assertThat;
import static org.awaitility.Awaitility.await;
import static yoneyama.dev.homepage.jooq.homepage_query.Tables.PROJECTION_CHECKPOINTS;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.OffsetDateTime;
import java.util.concurrent.CompletableFuture;
import org.jooq.DSLContext;
import org.junit.jupiter.api.Test;
import org.springframework.boot.builder.SpringApplicationBuilder;
import org.springframework.context.ConfigurableApplicationContext;
import yoneyama.dev.homepage.HomepageApplication;
import yoneyama.dev.homepage.TestcontainersConfiguration;

class ShutdownOverHttpTests {

  @Test
  void 止め始めてから待つ間もHTTPでリクエストを受け付ける() throws Exception {
    try (ConfigurableApplicationContext context =
        new SpringApplicationBuilder(HomepageApplication.class, TestcontainersConfiguration.class)
            .run(
                "--server.port=0",
                "--homepage.projection.auto-run=false",
                "--homepage.shutdown.drain-delay=2s")) {
      context
          .getBean(DSLContext.class)
          .update(PROJECTION_CHECKPOINTS)
          .set(PROJECTION_CHECKPOINTS.BUILT_AT, OffsetDateTime.now())
          .where(
              PROJECTION_CHECKPOINTS
                  .NAME
                  .eq("posts_v2")
                  .and(PROJECTION_CHECKPOINTS.BUILT_AT.isNull()))
          .execute();
      int port = context.getEnvironment().getRequiredProperty("local.server.port", Integer.class);
      assertThat(status(port, "/actuator/health")).isEqualTo(200);

      CompletableFuture<Void> closing = CompletableFuture.runAsync(context::close);

      await()
          .atMost(Duration.ofSeconds(1))
          .ignoreExceptions()
          .until(() -> status(port, "/actuator/health") == 503);
      assertThat(status(port, "/api/posts")).isEqualTo(200);
      closing.join();
    }
  }

  private static int status(int port, String path) throws IOException, InterruptedException {
    try (HttpClient client = HttpClient.newHttpClient()) {
      return client
          .send(
              HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + path)).build(),
              HttpResponse.BodyHandlers.discarding())
          .statusCode();
    }
  }
}

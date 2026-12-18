package yoneyama.dev.homepage.presentation.http;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Import;
import yoneyama.dev.homepage.TestcontainersConfiguration;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import(TestcontainersConfiguration.class)
class ForwardedHeadersTests {

  private static final String HSTS = "Strict-Transport-Security";

  @LocalServerPort int port;

  @Test
  void 手前の中継が元はHTTPSだったと伝えればHTTPSとして扱う() throws Exception {
    assertThat(send(request().header("X-Forwarded-Proto", "https")).headers().firstValue(HSTS))
        .isPresent();
  }

  @Test
  void 中継のヘッダーがなければHTTPのまま扱う() throws Exception {
    assertThat(send(request()).headers().firstValue(HSTS)).isEmpty();
  }

  private HttpRequest.Builder request() {
    return HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + "/api/posts"));
  }

  private static HttpResponse<Void> send(HttpRequest.Builder request)
      throws IOException, InterruptedException {
    try (HttpClient client = HttpClient.newHttpClient()) {
      return client.send(request.build(), HttpResponse.BodyHandlers.discarding());
    }
  }
}

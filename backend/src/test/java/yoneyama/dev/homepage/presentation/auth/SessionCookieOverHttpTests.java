package yoneyama.dev.homepage.presentation.auth;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.SpringBootTest.WebEnvironment;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Import;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import yoneyama.dev.homepage.TestcontainersConfiguration;

@SpringBootTest(webEnvironment = WebEnvironment.RANDOM_PORT)
@Import(TestcontainersConfiguration.class)
class SessionCookieOverHttpTests {

  private static final String PASSWORD = "correct-password";

  @DynamicPropertySource
  static void initialAdmin(DynamicPropertyRegistry registry) {
    registry.add("homepage.initial-admin.login-id", () -> "admin");
    registry.add(
        "homepage.initial-admin.password-hash",
        () -> "{bcrypt}" + new BCryptPasswordEncoder().encode(PASSWORD));
  }

  @LocalServerPort int port;

  @Test
  void 組み込みサーバーでもセッションのCookieに安全な属性が付く() throws Exception {
    HttpRequest login =
        HttpRequest.newBuilder(URI.create("http://localhost:%d/api/login".formatted(port)))
            .header("Content-Type", "application/json")
            .POST(
                HttpRequest.BodyPublishers.ofString(
                    "{\"loginId\":\"admin\",\"password\":\"%s\"}".formatted(PASSWORD)))
            .build();

    try (HttpClient client = HttpClient.newHttpClient()) {
      HttpResponse<String> response = client.send(login, HttpResponse.BodyHandlers.ofString());

      assertThat(response.statusCode()).isEqualTo(200);
      assertThat(response.headers().allValues("Set-Cookie"))
          .singleElement()
          .asString()
          .startsWith("SESSION=")
          .contains("HttpOnly", "Secure", "SameSite=Strict");
    }
  }
}

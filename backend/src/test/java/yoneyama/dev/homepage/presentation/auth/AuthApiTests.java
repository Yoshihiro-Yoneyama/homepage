package yoneyama.dev.homepage.presentation.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import jakarta.servlet.http.Cookie;
import java.nio.charset.StandardCharsets;
import java.util.Base64;
import org.jooq.DSLContext;
import org.jooq.impl.DSL;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import yoneyama.dev.homepage.TestcontainersConfiguration;

@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
class AuthApiTests {

  private static final String LOGIN_ID = "admin";
  private static final String PASSWORD = "correct-password";
  private static final String SESSION_COOKIE = "SESSION";

  @DynamicPropertySource
  static void initialAdmin(DynamicPropertyRegistry registry) {
    registry.add("homepage.initial-admin.login-id", () -> LOGIN_ID);
    registry.add(
        "homepage.initial-admin.password-hash",
        () ->
            "{bcrypt}"
                + new BCryptPasswordEncoder(SecurityConfiguration.ADMIN_PASSWORD_BCRYPT_COST)
                    .encode(PASSWORD));
  }

  @Autowired MockMvc mockMvc;

  @Autowired DSLContext dsl;

  @Test
  void ないIDでもあるIDと同じくらい時間をかけて断る() throws Exception {
    long existingId = fastestLoginNanos(LOGIN_ID);
    long unknownId = fastestLoginNanos("no-such-admin");

    assertThat(unknownId).isGreaterThan(existingId / 2);
  }

  @Test
  void 正しいパスワードでログインするとCSRFトークンとセッションのCookieを返す() throws Exception {
    MvcResult result =
        login(LOGIN_ID, PASSWORD)
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.headerName").value("X-CSRF-TOKEN"))
            .andExpect(jsonPath("$.token").isNotEmpty())
            .andReturn();

    assertThat(result.getResponse().getHeader(HttpHeaders.SET_COOKIE))
        .startsWith(SESSION_COOKIE + "=")
        .contains("HttpOnly", "Secure", "SameSite=Strict");
  }

  @Test
  void 間違ったパスワードではログインできない() throws Exception {
    login(LOGIN_ID, "wrong-password")
        .andExpect(status().isUnauthorized())
        .andExpect(code("LOGIN_FAILED"));
  }

  @Test
  void 存在しないログインIDでもパスワード違いと同じ401を返す() throws Exception {
    login("nobody", PASSWORD).andExpect(status().isUnauthorized()).andExpect(code("LOGIN_FAILED"));
  }

  @Test
  void 形式が正しくないログインIDでも400ではなく401を返す() throws Exception {
    login("   ", PASSWORD).andExpect(status().isUnauthorized()).andExpect(code("LOGIN_FAILED"));
  }

  @Test
  void JSONとして読めないログインのリクエストは400を返す() throws Exception {
    mockMvc
        .perform(post("/api/login").contentType(MediaType.APPLICATION_JSON).content("{not json"))
        .andExpect(status().isBadRequest())
        .andExpect(code("MALFORMED_REQUEST"));
  }

  @Test
  void ログインIDが欠けていると項目ごとのエラーを返す() throws Exception {
    mockMvc
        .perform(
            post("/api/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"password\":\"x\"}"))
        .andExpect(status().isBadRequest())
        .andExpect(code("VALIDATION_FAILED"))
        .andExpect(jsonPath("$.errors[0].field").value("loginId"))
        .andExpect(jsonPath("$.errors[0].code").value("REQUIRED"));
  }

  @Test
  void 存在しないパスはNOT_FOUNDを返す() throws Exception {
    mockMvc
        .perform(get("/api/no-such-path"))
        .andExpect(status().isNotFound())
        .andExpect(code("NOT_FOUND"));
  }

  @Test
  void ログインしていなければ管理用のAPIは401を返す() throws Exception {
    mockMvc
        .perform(get("/api/admin/session"))
        .andExpect(status().isUnauthorized())
        .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
        .andExpect(code("AUTHENTICATION_REQUIRED"))
        .andExpect(jsonPath("$.status").value(401))
        .andExpect(jsonPath("$.detail").doesNotExist());
  }

  @Test
  void ログインしていれば管理用のAPIでCSRFトークンを取り直せる() throws Exception {
    Session session = loginSession();

    mockMvc
        .perform(get("/api/admin/session").cookie(session.cookie()))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.token").isNotEmpty());
  }

  @Test
  void CSRFトークンがなければログアウトできない() throws Exception {
    Session session = loginSession();

    mockMvc
        .perform(post("/api/logout").cookie(session.cookie()))
        .andExpect(status().isForbidden())
        .andExpect(code("CSRF_TOKEN_INVALID"));
  }

  @Test
  void CSRFトークンを付けてログアウトするとセッションが使えなくなる() throws Exception {
    Session session = loginSession();

    mockMvc
        .perform(
            post("/api/logout")
                .cookie(session.cookie())
                .header("X-CSRF-TOKEN", session.csrfToken()))
        .andExpect(status().isNoContent());

    mockMvc
        .perform(get("/api/admin/session").cookie(session.cookie()))
        .andExpect(status().isUnauthorized());
  }

  @Test
  void ログインし直すとセッションIDとCSRFトークンが新しくなる() throws Exception {
    Session first = loginSession();
    Session second =
        toSession(
            mockMvc
                .perform(
                    post("/api/login")
                        .cookie(first.cookie())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(loginJson(LOGIN_ID, PASSWORD)))
                .andExpect(status().isOk())
                .andReturn());

    assertThat(second.cookie().getValue()).isNotEqualTo(first.cookie().getValue());
    mockMvc
        .perform(
            post("/api/logout").cookie(second.cookie()).header("X-CSRF-TOKEN", first.csrfToken()))
        .andExpect(status().isForbidden())
        .andExpect(code("CSRF_TOKEN_INVALID"));
    mockMvc
        .perform(
            post("/api/logout").cookie(second.cookie()).header("X-CSRF-TOKEN", second.csrfToken()))
        .andExpect(status().isNoContent());
  }

  @Test
  void セッションはDBに30分の有効期限で保存される() throws Exception {
    Session session = loginSession();
    String sessionId =
        new String(Base64.getDecoder().decode(session.cookie().getValue()), StandardCharsets.UTF_8);

    Integer maxInactiveInterval =
        dsl.select(DSL.field("max_inactive_interval", Integer.class))
            .from(DSL.table("homepage_auth.spring_session"))
            .where(DSL.field("session_id").eq(sessionId))
            .fetchSingle()
            .value1();

    assertThat(maxInactiveInterval).isEqualTo(30 * 60);
  }

  private org.springframework.test.web.servlet.ResultActions login(String loginId, String password)
      throws Exception {
    return mockMvc.perform(
        post("/api/login")
            .contentType(MediaType.APPLICATION_JSON)
            .content(loginJson(loginId, password)));
  }

  private static String loginJson(String loginId, String password) {
    return "{\"loginId\":\"%s\",\"password\":\"%s\"}".formatted(loginId, password);
  }

  private Session loginSession() throws Exception {
    return toSession(login(LOGIN_ID, PASSWORD).andExpect(status().isOk()).andReturn());
  }

  private static Session toSession(MvcResult result) throws Exception {
    String setCookie = result.getResponse().getHeader(HttpHeaders.SET_COOKIE);
    assertThat(setCookie).isNotNull();
    String value = setCookie.substring(SESSION_COOKIE.length() + 1, setCookie.indexOf(';'));
    String token = JsonPath.read(result.getResponse().getContentAsString(), "$.token");
    return new Session(new Cookie(SESSION_COOKIE, value), token);
  }

  private static org.springframework.test.web.servlet.ResultMatcher code(String code) {
    return jsonPath("$.code").value(code);
  }

  private record Session(Cookie cookie, String csrfToken) {}

  private long fastestLoginNanos(String loginId) throws Exception {
    long fastest = Long.MAX_VALUE;
    for (int attempt = 0; attempt < 3; attempt++) {
      long start = System.nanoTime();
      login(loginId, "wrong-password").andExpect(status().isUnauthorized());
      fastest = Math.min(fastest, System.nanoTime() - start);
    }
    return fastest;
  }
}

package yoneyama.dev.homepage.presentation;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import jakarta.servlet.http.Cookie;
import java.util.Objects;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.AbstractMockHttpServletRequestBuilder;

public record AdminSession(Cookie cookie, String csrfToken) {

  public static final String LOGIN_ID = "admin";
  public static final String PASSWORD = "correct-password";

  public static void registerInitialAdmin(DynamicPropertyRegistry registry) {
    registry.add("homepage.initial-admin.login-id", () -> LOGIN_ID);
    registry.add(
        "homepage.initial-admin.password-hash",
        () -> "{bcrypt}" + new BCryptPasswordEncoder().encode(PASSWORD));
  }

  public static AdminSession login(MockMvc mockMvc) throws Exception {
    MvcResult result =
        mockMvc
            .perform(
                post("/api/login")
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(
                        "{\"loginId\":\"%s\",\"password\":\"%s\"}".formatted(LOGIN_ID, PASSWORD)))
            .andExpect(status().isOk())
            .andReturn();
    String setCookie =
        Objects.requireNonNull(result.getResponse().getHeader(HttpHeaders.SET_COOKIE));
    String value = setCookie.substring("SESSION=".length(), setCookie.indexOf(';'));
    return new AdminSession(
        new Cookie("SESSION", value),
        JsonPath.read(result.getResponse().getContentAsString(), "$.token"));
  }

  public <B extends AbstractMockHttpServletRequestBuilder<B>> B authorize(B request) {
    return request.cookie(cookie).header("X-CSRF-TOKEN", csrfToken);
  }
}

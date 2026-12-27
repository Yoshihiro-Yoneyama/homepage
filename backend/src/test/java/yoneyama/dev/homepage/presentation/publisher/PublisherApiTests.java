package yoneyama.dev.homepage.presentation.publisher;

import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.transaction.annotation.Transactional;
import yoneyama.dev.homepage.TestcontainersConfiguration;
import yoneyama.dev.homepage.presentation.AdminSession;

@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Transactional
class PublisherApiTests {

  private static final String VALID_SIREN = "123 456 782";

  @DynamicPropertySource
  static void initialAdmin(DynamicPropertyRegistry registry) {
    AdminSession.registerInitialAdmin(registry);
  }

  @Autowired MockMvc mockMvc;

  AdminSession session;

  @BeforeEach
  void login() throws Exception {
    session = AdminSession.login(mockMvc);
  }

  @Test
  void 登録する前は公開用の運営者情報は404を返す() throws Exception {
    mockMvc
        .perform(get("/api/publisher"))
        .andExpect(status().isNotFound())
        .andExpect(jsonPath("$.code").value("PUBLISHER_NOT_FOUND"));
  }

  @Test
  void 管理画面で保存すると公開用の運営者情報としてログインせずに読める() throws Exception {
    perform(register(VALID_SIREN))
        .andExpect(status().isOk())
        .andExpect(header().string(HttpHeaders.ETAG, "\"1\""))
        .andExpect(jsonPath("$.version").value(1));

    mockMvc
        .perform(get("/api/publisher"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.name").value("練習 太郎"))
        .andExpect(jsonPath("$.address").value("練習用の住所"))
        .andExpect(jsonPath("$.phone").value("+33 1 99 00 00 00"))
        .andExpect(jsonPath("$.email").value("contact@example.com"))
        .andExpect(jsonPath("$.siren").value("123456782"))
        .andExpect(jsonPath("$.vatNumber").value(nullValue()))
        .andExpect(jsonPath("$.version").doesNotExist());
    perform(get("/api/admin/publisher"))
        .andExpect(status().isOk())
        .andExpect(header().string(HttpHeaders.ETAG, "\"1\""))
        .andExpect(jsonPath("$.version").value(1))
        .andExpect(jsonPath("$.publisher.name").value("練習 太郎"));
  }

  @Test
  void 住所をnullで保存すると公開用の運営者情報の住所もnullになる() throws Exception {
    perform(
            put("/api/admin/publisher")
                .header(HttpHeaders.IF_NONE_MATCH, "*")
                .content(publisherJson(VALID_SIREN).replace("\"練習用の住所\"", "null")))
        .andExpect(status().isOk());

    mockMvc
        .perform(get("/api/publisher"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.address").value(nullValue()))
        .andExpect(jsonPath("$.phone").value("+33 1 99 00 00 00"));
  }

  @Test
  void 検査用の数字が合わないSIRENは400を返す() throws Exception {
    perform(register("123456789"))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"))
        .andExpect(jsonPath("$.errors[0].field").value("siren"))
        .andExpect(jsonPath("$.errors[0].code").value("INVALID"));
  }

  @Test
  void 必須の項目がなければREQUIREDを返す() throws Exception {
    perform(
            put("/api/admin/publisher")
                .header(HttpHeaders.IF_NONE_MATCH, "*")
                .content("{\"phone\":\"\",\"email\":\"\",\"siren\":\"\"}"))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.errors[0].field").value("name"))
        .andExpect(jsonPath("$.errors[0].code").value("REQUIRED"));
  }

  @Test
  void 登録したあとに更新するときはIfMatchで読んだときのバージョンを渡す() throws Exception {
    perform(register(VALID_SIREN)).andExpect(status().isOk());

    perform(update("\"1\""))
        .andExpect(status().isOk())
        .andExpect(header().string(HttpHeaders.ETAG, "\"2\""));
  }

  @Test
  void 古いバージョンで更新すると412を返す() throws Exception {
    perform(register(VALID_SIREN)).andExpect(status().isOk());
    perform(update("\"1\"")).andExpect(status().isOk());

    perform(update("\"1\""))
        .andExpect(status().isPreconditionFailed())
        .andExpect(jsonPath("$.code").value("VERSION_CONFLICT"));
  }

  @Test
  void ログインしていなければ保存も管理用の参照もできない() throws Exception {
    mockMvc
        .perform(register(VALID_SIREN).contentType(MediaType.APPLICATION_JSON))
        .andExpect(status().isUnauthorized())
        .andExpect(jsonPath("$.code").value("AUTHENTICATION_REQUIRED"));
    mockMvc.perform(get("/api/admin/publisher")).andExpect(status().isUnauthorized());
  }

  private ResultActions perform(MockHttpServletRequestBuilder request) throws Exception {
    return mockMvc.perform(session.authorize(request).contentType(MediaType.APPLICATION_JSON));
  }

  private static MockHttpServletRequestBuilder register(String siren) {
    return put("/api/admin/publisher")
        .header(HttpHeaders.IF_NONE_MATCH, "*")
        .content(publisherJson(siren));
  }

  private static MockHttpServletRequestBuilder update(String ifMatch) {
    return put("/api/admin/publisher")
        .header(HttpHeaders.IF_MATCH, ifMatch)
        .content(publisherJson(VALID_SIREN));
  }

  private static String publisherJson(String siren) {
    return """
    {"name":"練習 太郎","address":"練習用の住所","phone":"+33 1 99 00 00 00",
     "email":"contact@example.com","siren":"%s","vatNumber":null}
    """
        .formatted(siren);
  }
}

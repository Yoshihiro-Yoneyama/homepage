package yoneyama.dev.homepage.presentation.profile;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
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
class ProfileApiTests {

  @DynamicPropertySource
  static void initialAdmin(DynamicPropertyRegistry registry) {
    AdminSession.registerInitialAdmin(registry);
  }

  @Autowired
  MockMvc mockMvc;

  AdminSession session;

  @BeforeEach
  void login() throws Exception {
    session = AdminSession.login(mockMvc);
  }

  @Test
  void 登録する前は公開用のプロフィールは404を返す() throws Exception {
    mockMvc.perform(get("/api/profile"))
        .andExpect(status().isNotFound())
        .andExpect(jsonPath("$.code").value("PROFILE_NOT_FOUND"));
  }

  @Test
  void 管理画面で保存すると公開用のプロフィールとしてログインせずに読める() throws Exception {
    perform(put("/api/admin/profile").content(profileJson(0, "https://github.com/Yoshihiro-Yoneyama")))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.version").value(1));

    mockMvc.perform(get("/api/profile"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.name").value("米山"))
        .andExpect(jsonPath("$.links[0].url").value("https://github.com/Yoshihiro-Yoneyama"))
        .andExpect(jsonPath("$.career[0].start").value("2021-04"))
        .andExpect(jsonPath("$.career[0].end").isEmpty())
        .andExpect(jsonPath("$.version").doesNotExist());
    perform(get("/api/admin/profile"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.version").value(1))
        .andExpect(jsonPath("$.profile.name").value("米山"));
  }

  @Test
  void javascriptのURLは400を返す() throws Exception {
    perform(put("/api/admin/profile").content(profileJson(0, "javascript:alert(1)")))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"))
        .andExpect(jsonPath("$.errors[0].field").value("links"))
        .andExpect(jsonPath("$.errors[0].code").value("INVALID"));
  }

  @Test
  void 必須の項目がなければREQUIREDを返す() throws Exception {
    perform(put("/api/admin/profile").content("{\"version\":0,\"bio\":\"\",\"links\":[],\"career\":[]}"))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.errors[0].field").value("name"))
        .andExpect(jsonPath("$.errors[0].code").value("REQUIRED"));
  }

  @Test
  void 古いバージョンで保存すると409を返す() throws Exception {
    perform(put("/api/admin/profile").content(profileJson(0, "https://example.com"))).andExpect(status().isOk());

    perform(put("/api/admin/profile").content(profileJson(0, "https://example.com")))
        .andExpect(status().isConflict())
        .andExpect(jsonPath("$.code").value("VERSION_CONFLICT"));
  }

  @Test
  void ログインしていなければ保存できない() throws Exception {
    mockMvc.perform(put("/api/admin/profile").contentType(MediaType.APPLICATION_JSON).content(profileJson(0, "https://example.com")))
        .andExpect(status().isUnauthorized())
        .andExpect(jsonPath("$.code").value("AUTHENTICATION_REQUIRED"));
  }

  private ResultActions perform(MockHttpServletRequestBuilder request) throws Exception {
    return mockMvc.perform(session.authorize(request).contentType(MediaType.APPLICATION_JSON));
  }

  private static String profileJson(int version, String url) {
    return """
        {"version":%d,"name":"米山","bio":"# 自己紹介","links":[{"label":"GitHub","url":"%s"}],
         "career":[{"start":"2021-04","end":null,"organization":"会社","role":"エンジニア","description":""}]}
        """.formatted(version, url);
  }
}

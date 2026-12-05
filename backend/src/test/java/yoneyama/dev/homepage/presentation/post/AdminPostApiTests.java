package yoneyama.dev.homepage.presentation.post;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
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
import org.springframework.test.web.servlet.ResultMatcher;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import yoneyama.dev.homepage.TestcontainersConfiguration;
import yoneyama.dev.homepage.presentation.AdminSession;

@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
class AdminPostApiTests {

  private static final String UNKNOWN_ID = "01a22916-1e8d-792d-bc48-b77efaa4ba3c";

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
  void 記事を作ると201とIDとバージョンを返す() throws Exception {
    perform(post("/api/admin/posts").content(draftJson("created-post")))
        .andExpect(status().isCreated())
        .andExpect(header().string("Location", org.hamcrest.Matchers.startsWith("/api/admin/posts/")))
        .andExpect(jsonPath("$.id").isNotEmpty())
        .andExpect(jsonPath("$.version").value(1));
  }

  @Test
  void 作成から削除までの操作でバージョンが1ずつ増える() throws Exception {
    String id = draft("api-lifecycle");

    perform(put("/api/admin/posts/" + id).content(editJson(1, "api-lifecycle"))).andExpect(status().isOk()).andExpect(jsonPath("$.version").value(2));
    perform(post("/api/admin/posts/" + id + "/publish").content(version(2))).andExpect(status().isOk()).andExpect(jsonPath("$.version").value(3));
    perform(post("/api/admin/posts/" + id + "/unpublish").content(version(3))).andExpect(status().isOk()).andExpect(jsonPath("$.version").value(4));
    perform(delete("/api/admin/posts/" + id).param("version", "4")).andExpect(status().isOk()).andExpect(jsonPath("$.version").value(5));
  }

  @Test
  void ログインしていなければ401を返す() throws Exception {
    mockMvc.perform(post("/api/admin/posts").contentType(MediaType.APPLICATION_JSON).content(draftJson("no-login")))
        .andExpect(status().isUnauthorized())
        .andExpect(code("AUTHENTICATION_REQUIRED"));
  }

  @Test
  void ログアウトしたあとに古いセッションで操作すると401を返す() throws Exception {
    perform(post("/api/logout")).andExpect(status().isNoContent());

    perform(post("/api/admin/posts").content(draftJson("after-logout")))
        .andExpect(status().isUnauthorized())
        .andExpect(code("AUTHENTICATION_REQUIRED"));
  }

  @Test
  void CSRFトークンがなければ403を返す() throws Exception {
    mockMvc.perform(post("/api/admin/posts").cookie(session.cookie()).contentType(MediaType.APPLICATION_JSON).content(draftJson("no-csrf")))
        .andExpect(status().isForbidden())
        .andExpect(code("CSRF_TOKEN_INVALID"));
  }

  @Test
  void 必須の項目がなければ項目ごとにREQUIREDを返す() throws Exception {
    perform(post("/api/admin/posts").content("{\"slug\":\"missing-title\",\"body\":\"# b\",\"tags\":[]}"))
        .andExpect(status().isBadRequest())
        .andExpect(code("VALIDATION_FAILED"))
        .andExpect(jsonPath("$.errors[0].field").value("title"))
        .andExpect(jsonPath("$.errors[0].code").value("REQUIRED"));
  }

  @Test
  void 値の制約に反すればINVALIDを返す() throws Exception {
    perform(post("/api/admin/posts").content("{\"slug\":\"Bad Slug\",\"title\":\"t\",\"body\":\"# b\",\"tags\":[]}"))
        .andExpect(status().isBadRequest())
        .andExpect(code("VALIDATION_FAILED"))
        .andExpect(jsonPath("$.errors[0].field").value("slug"))
        .andExpect(jsonPath("$.errors[0].code").value("INVALID"));
  }

  @Test
  void 削除のバージョンがなければREQUIREDを返す() throws Exception {
    perform(delete("/api/admin/posts/" + UNKNOWN_ID))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.errors[0].field").value("version"))
        .andExpect(jsonPath("$.errors[0].code").value("REQUIRED"));
  }

  @Test
  void 削除のバージョンが数でなければINVALIDを返す() throws Exception {
    perform(delete("/api/admin/posts/" + UNKNOWN_ID).param("version", "abc"))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.errors[0].field").value("version"))
        .andExpect(jsonPath("$.errors[0].code").value("INVALID"));
  }

  @Test
  void 存在しない記事は404を返す() throws Exception {
    perform(post("/api/admin/posts/" + UNKNOWN_ID + "/publish").content(version(1)))
        .andExpect(status().isNotFound())
        .andExpect(code("POST_NOT_FOUND"));
  }

  @Test
  void 形式が正しくないIDも404を返す() throws Exception {
    perform(post("/api/admin/posts/not-a-uuid/publish").content(version(1)))
        .andExpect(status().isNotFound())
        .andExpect(code("POST_NOT_FOUND"));
  }

  @Test
  void ほかの記事が使っているslugは409を返す() throws Exception {
    draft("api-taken-slug");

    perform(post("/api/admin/posts").content(draftJson("api-taken-slug")))
        .andExpect(status().isConflict())
        .andExpect(code("POST_SLUG_DUPLICATED"));
  }

  @Test
  void 公開したことのある記事のslugを変えると409を返す() throws Exception {
    String id = draft("api-locked-slug");
    perform(post("/api/admin/posts/" + id + "/publish").content(version(1))).andExpect(status().isOk());

    perform(put("/api/admin/posts/" + id).content(editJson(2, "api-renamed-slug")))
        .andExpect(status().isConflict())
        .andExpect(code("POST_SLUG_LOCKED"));
  }

  @Test
  void 下書きを非公開にすると409を返す() throws Exception {
    String id = draft("api-draft-unpublish");

    perform(post("/api/admin/posts/" + id + "/unpublish").content(version(1)))
        .andExpect(status().isConflict())
        .andExpect(code("POST_NOT_PUBLISHED"));
  }

  @Test
  void 削除した記事を操作すると409を返す() throws Exception {
    String id = draft("api-deleted");
    perform(delete("/api/admin/posts/" + id).param("version", "1")).andExpect(status().isOk());

    perform(post("/api/admin/posts/" + id + "/publish").content(version(2)))
        .andExpect(status().isConflict())
        .andExpect(code("POST_DELETED"));
  }

  @Test
  void 古いバージョンで操作すると409を返す() throws Exception {
    String id = draft("api-stale");
    perform(post("/api/admin/posts/" + id + "/publish").content(version(1))).andExpect(status().isOk());

    perform(post("/api/admin/posts/" + id + "/unpublish").content(version(1)))
        .andExpect(status().isConflict())
        .andExpect(code("VERSION_CONFLICT"));
  }

  @Test
  void コマンドは追記したイベントのpositionを返す() throws Exception {
    perform(post("/api/admin/posts").content(draftJson("api-position")))
        .andExpect(status().isCreated())
        .andExpect(jsonPath("$.position").value(org.hamcrest.Matchers.greaterThan(0)));
  }

  @Test
  void 保存した直後にpositionを付けて読むと反映済みの内容を返す() throws Exception {
    String response = draftResponse("api-read-after-write");
    String id = JsonPath.read(response, "$.id");
    long position = ((Number) JsonPath.read(response, "$.position")).longValue();

    perform(get("/api/admin/posts/" + id).param("minPosition", String.valueOf(position)))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.post.id").value(id))
        .andExpect(jsonPath("$.post.version").value(1))
        .andExpect(jsonPath("$.post.status").value("DRAFT"))
        .andExpect(jsonPath("$.post.body").value("# Hello"))
        .andExpect(jsonPath("$.readModel.status").value("CAUGHT_UP"));
    perform(get("/api/admin/posts").param("minPosition", String.valueOf(position)))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.posts[?(@.id == '%s')]".formatted(id)).exists())
        .andExpect(jsonPath("$.readModel.status").value("CAUGHT_UP"));
    perform(get("/api/admin/read-models/posts").param("minPosition", String.valueOf(position)))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.status").value("CAUGHT_UP"));
  }

  @Test
  void まだ反映されていない位置を指定すると状態の確認はLAGGINGを返す() throws Exception {
    perform(get("/api/admin/read-models/posts").param("minPosition", String.valueOf(Long.MAX_VALUE)))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.status").value("LAGGING"));
  }

  @Test
  void 反映を待っても見つからない記事は503を返す() throws Exception {
    perform(get("/api/admin/posts/" + UNKNOWN_ID).param("minPosition", String.valueOf(Long.MAX_VALUE)))
        .andExpect(status().isServiceUnavailable())
        .andExpect(code("READ_MODEL_LAGGING"));
  }

  @Test
  void 反映済みなのに見つからない記事は404を返す() throws Exception {
    perform(get("/api/admin/posts/" + UNKNOWN_ID))
        .andExpect(status().isNotFound())
        .andExpect(code("POST_NOT_FOUND"));
  }

  @Test
  void ログインしていなければ管理用の一覧は401を返す() throws Exception {
    mockMvc.perform(get("/api/admin/posts"))
        .andExpect(status().isUnauthorized())
        .andExpect(code("AUTHENTICATION_REQUIRED"));
  }

  private String draftResponse(String slug) throws Exception {
    return perform(post("/api/admin/posts").content(draftJson(slug)))
        .andExpect(status().isCreated())
        .andReturn().getResponse().getContentAsString();
  }

  private String draft(String slug) throws Exception {
    String response = perform(post("/api/admin/posts").content(draftJson(slug)))
        .andExpect(status().isCreated())
        .andReturn().getResponse().getContentAsString();
    return JsonPath.read(response, "$.id");
  }

  private ResultActions perform(MockHttpServletRequestBuilder request) throws Exception {
    return mockMvc.perform(session.authorize(request).contentType(MediaType.APPLICATION_JSON));
  }

  private static String draftJson(String slug) {
    return "{\"slug\":\"%s\",\"title\":\"はじめての記事\",\"body\":\"# Hello\",\"tags\":[\"java\"]}".formatted(slug);
  }

  private static String editJson(int version, String slug) {
    return "{\"version\":%d,\"slug\":\"%s\",\"title\":\"改訂版\",\"body\":\"# Revised\",\"tags\":[\"java\"]}".formatted(version, slug);
  }

  private static String version(int version) {
    return "{\"version\":%d}".formatted(version);
  }

  private static ResultMatcher code(String code) {
    return jsonPath("$.code").value(code);
  }
}

package yoneyama.dev.homepage.presentation.image;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import org.jooq.DSLContext;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import yoneyama.dev.homepage.TestcontainersConfiguration;
import yoneyama.dev.homepage.infrastructure.image.TestImages;
import yoneyama.dev.homepage.jooq.homepage_image.Tables;
import yoneyama.dev.homepage.presentation.AdminSession;

@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
class AdminImageApiTests {

  private static final Path IMAGES = createImagesDirectory();

  @DynamicPropertySource
  static void properties(DynamicPropertyRegistry registry) {
    AdminSession.registerInitialAdmin(registry);
    registry.add("homepage.images.directory", IMAGES::toString);
  }

  @Autowired MockMvc mockMvc;

  @Autowired DSLContext dsl;

  AdminSession session;

  @BeforeEach
  void login() throws Exception {
    session = AdminSession.login(mockMvc);
  }

  @Test
  void 画像を保存すると201と公開するURLと大きさを返す() throws Exception {
    String body =
        mockMvc
            .perform(
                session.authorize(
                    multipart("/api/admin/images").file(file(TestImages.png(30, 20)))))
            .andExpect(status().isCreated())
            .andExpect(
                header()
                    .string(
                        "Location",
                        org.hamcrest.Matchers.matchesPattern("/images/[0-9a-f]{64}\\.png")))
            .andExpect(jsonPath("$.width").value(30))
            .andExpect(jsonPath("$.height").value(20))
            .andReturn()
            .getResponse()
            .getContentAsString();

    String url = JsonPath.read(body, "$.url");
    String hash = url.substring("/images/".length(), url.length() - ".png".length());
    assertThat(IMAGES.resolve(hash + ".png")).isRegularFile();
    assertThat(dsl.fetchExists(Tables.IMAGES, Tables.IMAGES.HASH.eq(hash))).isTrue();
  }

  @Test
  void 同じ画像を二度保存すると同じURLを返す() throws Exception {
    byte[] png = TestImages.png(12, 12);

    String first = upload(png);
    String second = upload(png);

    assertThat(second).isEqualTo(first);
  }

  @Test
  void JPEGとPNG以外は415で断る() throws Exception {
    byte[] svg =
        "<svg xmlns=\"http://www.w3.org/2000/svg\"></svg>".getBytes(StandardCharsets.UTF_8);

    mockMvc
        .perform(session.authorize(multipart("/api/admin/images").file(file(svg))))
        .andExpect(status().isUnsupportedMediaType())
        .andExpect(jsonPath("$.code").value("IMAGE_FORMAT_UNSUPPORTED"));
  }

  @Test
  void 画像として読めなければ422で断る() throws Exception {
    byte[] broken = java.util.Arrays.copyOf(TestImages.jpeg(40, 40), 40);

    mockMvc
        .perform(session.authorize(multipart("/api/admin/images").file(file(broken))))
        .andExpect(status().isUnprocessableContent())
        .andExpect(jsonPath("$.code").value("IMAGE_UNREADABLE"));
  }

  @Test
  void ファイルがなければ400で項目を知らせる() throws Exception {
    mockMvc
        .perform(session.authorize(multipart("/api/admin/images")))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"))
        .andExpect(jsonPath("$.errors[0].field").value("file"));
  }

  @Test
  void ログインしていなければ401を返す() throws Exception {
    mockMvc
        .perform(multipart("/api/admin/images").file(file(TestImages.png(4, 4))))
        .andExpect(status().isUnauthorized())
        .andExpect(jsonPath("$.code").value("AUTHENTICATION_REQUIRED"));
  }

  @Test
  void CSRFトークンがなければ403を返す() throws Exception {
    mockMvc
        .perform(
            multipart("/api/admin/images")
                .file(file(TestImages.png(4, 4)))
                .cookie(session.cookie()))
        .andExpect(status().isForbidden())
        .andExpect(jsonPath("$.code").value("CSRF_TOKEN_INVALID"));
  }

  private String upload(byte[] content) throws Exception {
    String body =
        mockMvc
            .perform(session.authorize(multipart("/api/admin/images").file(file(content))))
            .andExpect(status().isCreated())
            .andReturn()
            .getResponse()
            .getContentAsString();
    return JsonPath.read(body, "$.url");
  }

  private static MockMultipartFile file(byte[] content) {
    return new MockMultipartFile("file", "upload", "application/octet-stream", content);
  }

  private static Path createImagesDirectory() {
    try {
      return Files.createTempDirectory("homepage-images-");
    } catch (java.io.IOException e) {
      throw new java.io.UncheckedIOException(e);
    }
  }
}

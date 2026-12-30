package yoneyama.dev.homepage.presentation.post;

import static org.awaitility.Awaitility.await;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Duration;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.test.web.servlet.MockMvc;
import yoneyama.dev.homepage.TestcontainersConfiguration;
import yoneyama.dev.homepage.application.post.command.draftpost.DraftPost;
import yoneyama.dev.homepage.application.post.command.draftpost.DraftPostInput;
import yoneyama.dev.homepage.application.post.command.draftpost.DraftPostOutput;
import yoneyama.dev.homepage.application.post.command.publishpost.PublishPost;
import yoneyama.dev.homepage.application.post.command.publishpost.PublishPostInput;

@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
class PublicPostApiTests {

  private static final Duration TIMEOUT = Duration.ofSeconds(10);

  @Autowired MockMvc mockMvc;

  @Autowired DraftPost draftPost;

  @Autowired PublishPost publishPost;

  @Test
  void ログインしなくても公開中の記事を一覧とslugで取得できる() throws Exception {
    String tag = uniqueTag();
    String slug = "public-" + tag;
    DraftPostOutput drafted =
        draftPost.execute(new DraftPostInput(slug, "公開の記事", "# Public", List.of("AI-" + tag)));
    publishPost.execute(new PublishPostInput(drafted.postId(), 1));
    await()
        .atMost(TIMEOUT)
        .until(() ->
            mockMvc.perform(get("/api/posts/" + slug)).andReturn().getResponse().getStatus()
                == 200);

    mockMvc
        .perform(get("/api/posts").param("tag", "ai-" + tag))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.posts.length()").value(1))
        .andExpect(jsonPath("$.posts[0].slug").value(slug))
        .andExpect(jsonPath("$.posts[0].title").value("公開の記事"))
        .andExpect(jsonPath("$.posts[0].tags[0]").value("AI-" + tag))
        .andExpect(jsonPath("$.posts[0].firstPublishedAt").isNotEmpty())
        .andExpect(jsonPath("$.posts[0].body").doesNotExist())
        .andExpect(jsonPath("$.nextCursor").value(org.hamcrest.Matchers.nullValue()));

    mockMvc
        .perform(get("/api/posts/" + slug))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.title").value("公開の記事"))
        .andExpect(jsonPath("$.body").value("# Public"))
        .andExpect(jsonPath("$.id").doesNotExist())
        .andExpect(jsonPath("$.version").doesNotExist());
  }

  @Test
  void 公開の参照はブラウザには毎回確かめさせて共有キャッシュには1分だけ使わせ同じ内容ならETagで304を返す() throws Exception {
    String tag = uniqueTag();
    String slug = "cache-" + tag;
    DraftPostOutput drafted =
        draftPost.execute(new DraftPostInput(slug, "キャッシュの記事", "本文", List.of(tag)));
    publishPost.execute(new PublishPostInput(drafted.postId(), 1));
    await()
        .atMost(TIMEOUT)
        .until(() ->
            mockMvc.perform(get("/api/posts/" + slug)).andReturn().getResponse().getStatus()
                == 200);

    String etag =
        mockMvc
            .perform(get("/api/posts/" + slug))
            .andExpect(status().isOk())
            .andExpect(header().string(HttpHeaders.CACHE_CONTROL, "max-age=0, public, s-maxage=60"))
            .andExpect(header().exists(HttpHeaders.ETAG))
            .andReturn()
            .getResponse()
            .getHeader(HttpHeaders.ETAG);

    mockMvc
        .perform(
            get("/api/posts/" + slug)
                .header(HttpHeaders.IF_NONE_MATCH, java.util.Objects.requireNonNull(etag)))
        .andExpect(status().isNotModified());
    mockMvc
        .perform(get("/api/posts").param("tag", tag))
        .andExpect(
            header()
                .string(HttpHeaders.CACHE_CONTROL, org.hamcrest.Matchers.containsString("public")));
  }

  @Test
  void 見つからない記事の応答はキャッシュさせない() throws Exception {
    mockMvc
        .perform(get("/api/posts/no-such-post-" + uniqueTag()))
        .andExpect(status().isNotFound())
        .andExpect(
            header()
                .string(
                    HttpHeaders.CACHE_CONTROL, org.hamcrest.Matchers.containsString("no-store")));
  }

  @Test
  void 公開していない記事は404を返す() throws Exception {
    String slug = "draft-" + uniqueTag();
    draftPost.execute(new DraftPostInput(slug, "下書き", "# Draft", List.of()));

    mockMvc
        .perform(get("/api/posts/" + slug))
        .andExpect(status().isNotFound())
        .andExpect(jsonPath("$.code").value("POST_NOT_FOUND"));
  }

  @Test
  void カーソルの形式が正しくなければ400を返す() throws Exception {
    mockMvc
        .perform(get("/api/posts").param("cursor", "not-a-cursor!"))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"))
        .andExpect(jsonPath("$.errors[0].field").value("cursor"))
        .andExpect(jsonPath("$.errors[0].code").value("INVALID"));
  }

  @Test
  void ログインしなくても棚を1つ取得でき共有キャッシュとETagが付く() throws Exception {
    String tag = uniqueTag();
    String slug = "shelf-" + tag;
    DraftPostOutput drafted =
        draftPost.execute(new DraftPostInput(slug, "棚の記事", "本文です", List.of(tag)));
    publishPost.execute(new PublishPostInput(drafted.postId(), 1));
    await()
        .atMost(TIMEOUT)
        .until(() ->
            mockMvc.perform(get("/api/posts/" + slug)).andReturn().getResponse().getStatus()
                == 200);

    mockMvc
        .perform(get("/api/shelf").param("number", "1").param("tag", tag))
        .andExpect(status().isOk())
        .andExpect(header().string(HttpHeaders.CACHE_CONTROL, "max-age=0, public, s-maxage=60"))
        .andExpect(header().exists(HttpHeaders.ETAG))
        .andExpect(jsonPath("$.number").value(1))
        .andExpect(jsonPath("$.count").value(1))
        .andExpect(jsonPath("$.books.length()").value(1))
        .andExpect(jsonPath("$.books[0].slug").value(slug))
        .andExpect(jsonPath("$.books[0].title").value("棚の記事"))
        .andExpect(jsonPath("$.books[0].tags[0]").value(tag))
        .andExpect(jsonPath("$.books[0].firstPublishedAt").isNotEmpty())
        .andExpect(jsonPath("$.books[0].length").value(4))
        .andExpect(jsonPath("$.books[0].body").doesNotExist())
        .andExpect(jsonPath("$.books[0].id").doesNotExist())
        .andExpect(jsonPath("$.tags").isArray());
  }

  @Test
  void 棚の番号が正しくなければ400を返す() throws Exception {
    mockMvc
        .perform(get("/api/shelf").param("number", "0"))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"))
        .andExpect(jsonPath("$.errors[0].field").value("number"));
    mockMvc
        .perform(get("/api/shelf").param("number", "first"))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"));
  }

  @Test
  void タグの形式が正しくなければ400を返す() throws Exception {
    mockMvc
        .perform(get("/api/posts").param("tag", "two words"))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"));
  }

  private static String uniqueTag() {
    return "t" + UUID.randomUUID().toString().replace("-", "").substring(0, 12);
  }
}

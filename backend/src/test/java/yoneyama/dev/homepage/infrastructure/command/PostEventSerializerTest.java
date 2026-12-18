package yoneyama.dev.homepage.infrastructure.command;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Instant;
import java.util.List;
import org.jooq.JSONB;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.MethodSource;
import tools.jackson.databind.exc.MismatchedInputException;
import yoneyama.dev.homepage.domain.Id;
import yoneyama.dev.homepage.domain.post.Body;
import yoneyama.dev.homepage.domain.post.Post;
import yoneyama.dev.homepage.domain.post.PostEvent;
import yoneyama.dev.homepage.domain.post.PostEvent.PostDeleted;
import yoneyama.dev.homepage.domain.post.PostEvent.PostDrafted;
import yoneyama.dev.homepage.domain.post.PostEvent.PostEdited;
import yoneyama.dev.homepage.domain.post.PostEvent.PostPublished;
import yoneyama.dev.homepage.domain.post.PostEvent.PostUnpublished;
import yoneyama.dev.homepage.domain.post.Slug;
import yoneyama.dev.homepage.domain.post.Tag;
import yoneyama.dev.homepage.domain.post.Tags;
import yoneyama.dev.homepage.domain.post.Title;

class PostEventSerializerTest {

  private static final Id<Post> ID = Id.of("01a22916-1e8d-792d-bc48-b77efaa4ba3c");
  private static final Instant NOW = Instant.parse("2026-12-02T00:00:00Z");
  private static final PostDrafted DRAFTED =
      new PostDrafted(
          ID,
          new Slug("hello-world"),
          new Title("はじめての記事"),
          new Body("# Hello"),
          new Tags(List.of(new Tag("java"), new Tag("spring"))),
          NOW);

  private final PostEventSerializer serializer = new PostEventSerializer();

  static List<PostEvent> events() {
    return List.of(
        DRAFTED,
        new PostEdited(
            ID,
            new Slug("renamed"),
            new Title("改訂版"),
            new Body("# Revised"),
            new Tags(List.of()),
            NOW),
        new PostPublished(ID, NOW),
        new PostUnpublished(ID, NOW),
        new PostDeleted(ID, NOW));
  }

  @ParameterizedTest
  @MethodSource("events")
  void JSONにしてから戻すと同じイベントになる(PostEvent event) {
    assertThat(serializer.deserialize(ID, NOW, serializer.serialize(event))).isEqualTo(event);
  }

  @Test
  void PostDraftedはIDと時刻を含まないJSONで保存する() {
    SerializedEvent serialized = serializer.serialize(DRAFTED);

    assertThat(serialized.type()).isEqualTo("PostDrafted");
    assertThat(serialized.version()).isEqualTo(1);
    assertThat(serialized.payload())
        .isEqualTo(
            JSONB.valueOf(
                "{\"slug\":\"hello-world\",\"title\":\"はじめての記事\",\"body\":\"# Hello\",\"tags\":[\"java\",\"spring\"]}"));
  }

  @Test
  void 状態だけが変わるイベントは空のJSONで保存する() {
    assertThat(serializer.serialize(new PostPublished(ID, NOW)).payload())
        .isEqualTo(JSONB.valueOf("{}"));
  }

  @Test
  void 未知のイベントは読めない() {
    assertThatThrownBy(() ->
            serializer.deserialize(
                ID, NOW, new SerializedEvent("PostArchived", 1, JSONB.valueOf("{}"))))
        .isInstanceOf(IllegalStateException.class);
  }

  @Test
  void 知らない版のイベントは読めない() {
    assertThatThrownBy(() ->
            serializer.deserialize(
                ID, NOW, new SerializedEvent("PostPublished", 2, JSONB.valueOf("{}"))))
        .isInstanceOf(IllegalStateException.class);
  }

  @Test
  void 項目が欠けたJSONは読めない() {
    JSONB missingTags = JSONB.valueOf("{\"slug\":\"hello-world\",\"title\":\"t\",\"body\":\"b\"}");

    assertThatThrownBy(() ->
            serializer.deserialize(ID, NOW, new SerializedEvent("PostDrafted", 1, missingTags)))
        .isInstanceOf(MismatchedInputException.class)
        .hasMessageContaining("Missing creator property 'tags'");
  }

  @Test
  void 項目がnullのJSONは読めない() {
    JSONB nullTitle =
        JSONB.valueOf("{\"slug\":\"hello-world\",\"title\":null,\"body\":\"b\",\"tags\":[]}");

    assertThatThrownBy(
            () -> serializer.deserialize(ID, NOW, new SerializedEvent("PostDrafted", 1, nullTitle)))
        .isInstanceOf(MismatchedInputException.class)
        .hasMessageContaining("Null value for creator property 'title'");
  }

  @Test
  void 知らない項目を含むJSONは読めない() {
    assertThatThrownBy(() ->
            serializer.deserialize(
                ID, NOW, new SerializedEvent("PostPublished", 1, JSONB.valueOf("{\"extra\":1}"))))
        .isInstanceOf(RuntimeException.class);
  }

  @Test
  void 値の制約に反するJSONは読めない() {
    JSONB blankTitle =
        JSONB.valueOf("{\"slug\":\"hello-world\",\"title\":\" \",\"body\":\"b\",\"tags\":[]}");

    assertThatThrownBy(() ->
            serializer.deserialize(ID, NOW, new SerializedEvent("PostDrafted", 1, blankTitle)))
        .isInstanceOf(IllegalArgumentException.class);
  }
}

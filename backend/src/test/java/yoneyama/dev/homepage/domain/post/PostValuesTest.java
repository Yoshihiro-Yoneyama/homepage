package yoneyama.dev.homepage.domain.post;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatNoException;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.Arrays;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import yoneyama.dev.homepage.domain.InvalidValueException;

class PostValuesTest {

  @ParameterizedTest
  @ValueSource(strings = {"abc", "hello-world", "post-2026-11-30", "a1b2c3"})
  void slugは英小文字と数字をハイフンでつないだ形を受け付ける(String value) {
    assertThatNoException().isThrownBy(() -> new Slug(value));
  }

  @ParameterizedTest
  @ValueSource(
      strings = {
        "ab",
        "Hello",
        "hello_world",
        "-hello",
        "hello-",
        "hello--world",
        "日本語のslug",
        "hello world"
      })
  void slugはそれ以外の形を受け付けない(String value) {
    assertThatThrownBy(() -> new Slug(value))
        .isInstanceOfSatisfying(
            InvalidValueException.class, e -> assertThat(e.valueName()).isEqualTo("slug"));
  }

  @Test
  void slugは50文字まで() {
    assertThatNoException().isThrownBy(() -> new Slug("a".repeat(50)));
    assertThatThrownBy(() -> new Slug("a".repeat(51)))
        .isInstanceOfSatisfying(
            InvalidValueException.class, e -> assertThat(e.valueName()).isEqualTo("slug"));
  }

  @Test
  void タイトルは100文字まで_絵文字も1文字と数える() {
    assertThatNoException().isThrownBy(() -> new Title("😀".repeat(100)));
    assertThatThrownBy(() -> new Title("あ".repeat(101)))
        .isInstanceOfSatisfying(
            InvalidValueException.class, e -> assertThat(e.valueName()).isEqualTo("title"));
  }

  @Test
  void タイトルは空白だけにできない() {
    assertThatThrownBy(() -> new Title("  "))
        .isInstanceOfSatisfying(
            InvalidValueException.class, e -> assertThat(e.valueName()).isEqualTo("title"));
  }

  @Test
  void 本文は100000文字まで() {
    assertThatNoException().isThrownBy(() -> new Body("a".repeat(100_000)));
    assertThatThrownBy(() -> new Body("a".repeat(100_001)))
        .isInstanceOfSatisfying(
            InvalidValueException.class, e -> assertThat(e.valueName()).isEqualTo("body"));
  }

  @Test
  void 本文は空白だけにできない() {
    assertThatThrownBy(() -> new Body("\n"))
        .isInstanceOfSatisfying(
            InvalidValueException.class, e -> assertThat(e.valueName()).isEqualTo("body"));
  }

  @Test
  void タグは前後の空白だけを除いて書いたとおりに持つ() {
    assertThat(new Tag("  Spring-Boot ").value()).isEqualTo("Spring-Boot");
  }

  @Test
  void タグのキーは小文字にそろえる() {
    assertThat(new Tag("Spring-Boot").key()).isEqualTo(new Tag("spring-boot").key());
  }

  @ParameterizedTest
  @ValueSource(strings = {"", "  ", "spring boot"})
  void タグは空や空白を含む値を受け付けない(String value) {
    assertThatThrownBy(() -> new Tag(value))
        .isInstanceOfSatisfying(
            InvalidValueException.class, e -> assertThat(e.valueName()).isEqualTo("tags"));
  }

  @Test
  void タグは30文字まで() {
    assertThatNoException().isThrownBy(() -> new Tag("a".repeat(30)));
    assertThatThrownBy(() -> new Tag("a".repeat(31)))
        .isInstanceOfSatisfying(
            InvalidValueException.class, e -> assertThat(e.valueName()).isEqualTo("tags"));
  }

  @Test
  void タグは5個まで() {
    List<Tag> five = List.of(new Tag("a"), new Tag("b"), new Tag("c"), new Tag("d"), new Tag("e"));
    assertThatNoException().isThrownBy(() -> new Tags(five));
    List<Tag> six =
        List.of(new Tag("a"), new Tag("b"), new Tag("c"), new Tag("d"), new Tag("e"), new Tag("f"));
    assertThatThrownBy(() -> new Tags(six))
        .isInstanceOfSatisfying(
            InvalidValueException.class, e -> assertThat(e.valueName()).isEqualTo("tags"));
  }

  @Test
  @SuppressWarnings("NullAway")
  void 値オブジェクトはnullを受け付けない() {
    assertThatThrownBy(() -> new Slug(null)).isInstanceOf(NullPointerException.class);
    assertThatThrownBy(() -> new Title(null)).isInstanceOf(NullPointerException.class);
    assertThatThrownBy(() -> new Body(null)).isInstanceOf(NullPointerException.class);
    assertThatThrownBy(() -> new Tag(null)).isInstanceOf(NullPointerException.class);
    assertThatThrownBy(() -> new Tags(null)).isInstanceOf(NullPointerException.class);
    assertThatThrownBy(() -> new Tags(Arrays.asList(new Tag("java"), null)))
        .isInstanceOf(NullPointerException.class);
  }

  @Test
  void 大文字小文字だけが違うタグは重複とみなす() {
    assertThatThrownBy(() -> new Tags(List.of(new Tag("Java"), new Tag("java"))))
        .isInstanceOfSatisfying(
            InvalidValueException.class, e -> assertThat(e.valueName()).isEqualTo("tags"));
  }
}

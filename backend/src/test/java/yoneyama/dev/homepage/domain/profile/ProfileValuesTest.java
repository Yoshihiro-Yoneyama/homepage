package yoneyama.dev.homepage.domain.profile;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatNoException;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.YearMonth;
import java.util.Collections;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import yoneyama.dev.homepage.domain.InvalidValueException;

class ProfileValuesTest {

  private static final YearMonth APRIL_2020 = YearMonth.of(2020, 4);

  @Test
  void 名前は前後の空白を除いて1から50文字() {
    assertThat(new DisplayName("  米山  ").value()).isEqualTo("米山");
    assertThatNoException().isThrownBy(() -> new DisplayName("😀".repeat(50)));
    assertInvalid("name", () -> new DisplayName("あ".repeat(51)));
    assertInvalid("name", () -> new DisplayName("   "));
  }

  @Test
  void 自己紹介は空でもよく5000文字まで() {
    assertThatNoException().isThrownBy(() -> new Bio(""));
    assertThatNoException().isThrownBy(() -> new Bio("あ".repeat(5_000)));
    assertInvalid("bio", () -> new Bio("あ".repeat(5_001)));
  }

  @ParameterizedTest
  @ValueSource(
      strings = {
        "https://github.com/Yoshihiro-Yoneyama",
        "https://example.com",
        "https://example.com/path?q=1#top"
      })
  void リンクはhttpsのURLを受け付ける(String url) {
    assertThat(ProfileLink.of("GitHub", url).url().toString()).isEqualTo(url);
  }

  @ParameterizedTest
  @ValueSource(
      strings = {
        "javascript:alert(1)",
        "JAVASCRIPT:alert(1)",
        "data:text/html,<script>alert(1)</script>",
        "http://example.com",
        "mailto:someone@example.com",
        "//example.com",
        "/relative",
        "https://user:pass@example.com",
        "https:///no-host",
        "not a url"
      })
  void リンクはhttps以外のURLとホストのないURLと認証情報を含むURLを受け付けない(String url) {
    assertInvalid("links", () -> ProfileLink.of("Link", url));
  }

  @Test
  void リンクのURLは2000文字まで() {
    String prefix = "https://example.com/";
    assertThatNoException()
        .isThrownBy(() -> ProfileLink.of("Long", prefix + "a".repeat(2_000 - prefix.length())));
    assertInvalid(
        "links", () -> ProfileLink.of("Long", prefix + "a".repeat(2_001 - prefix.length())));
  }

  @Test
  void リンクの表示名は1から50文字() {
    assertInvalid("links", () -> ProfileLink.of(" ", "https://example.com"));
    assertThat(ProfileLink.of("あ".repeat(50), "https://example.com").label()).hasSize(50);
    assertInvalid("links", () -> ProfileLink.of("a".repeat(51), "https://example.com"));
  }

  @Test
  void リンクは10個まで() {
    ProfileLink link = ProfileLink.of("Link", "https://example.com");
    assertThatNoException().isThrownBy(() -> new ProfileLinks(Collections.nCopies(10, link)));
    assertInvalid("links", () -> new ProfileLinks(Collections.nCopies(11, link)));
  }

  @Test
  void 経歴は終わりのない今の経歴を受け付け終わりが始まりより前なら受け付けない() {
    assertThat(new CareerEntry(APRIL_2020, Optional.empty(), "会社", "エンジニア", "").end()).isEmpty();
    assertThatNoException()
        .isThrownBy(() -> new CareerEntry(APRIL_2020, Optional.of(APRIL_2020), "会社", "", ""));
    assertInvalid(
        "career",
        () -> new CareerEntry(APRIL_2020, Optional.of(APRIL_2020.minusMonths(1)), "会社", "", ""));
  }

  @Test
  void 経歴の組織は1から100文字で役割は100文字まで説明は1000文字まで() {
    assertInvalid("career", () -> new CareerEntry(APRIL_2020, Optional.empty(), " ", "", ""));
    assertInvalid(
        "career", () -> new CareerEntry(APRIL_2020, Optional.empty(), "あ".repeat(101), "", ""));
    assertInvalid(
        "career", () -> new CareerEntry(APRIL_2020, Optional.empty(), "会社", "あ".repeat(101), ""));
    assertInvalid(
        "career", () -> new CareerEntry(APRIL_2020, Optional.empty(), "会社", "", "あ".repeat(1_001)));
  }

  @Test
  void 経歴は30件まで() {
    CareerEntry entry = new CareerEntry(APRIL_2020, Optional.empty(), "会社", "", "");
    assertThatNoException().isThrownBy(() -> new Career(Collections.nCopies(30, entry)));
    assertInvalid("career", () -> new Career(Collections.nCopies(31, entry)));
  }

  private static void assertInvalid(String valueName, Runnable creation) {
    assertThatThrownBy(creation::run)
        .isInstanceOfSatisfying(
            InvalidValueException.class, e -> assertThat(e.valueName()).isEqualTo(valueName));
  }
}

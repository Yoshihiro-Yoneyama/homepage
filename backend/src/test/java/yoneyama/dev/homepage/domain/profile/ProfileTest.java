package yoneyama.dev.homepage.domain.profile;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.Test;

class ProfileTest {

  private static final Instant REGISTERED_AT = Instant.parse("2026-12-01T00:00:00Z");
  private static final Instant REVISED_AT = Instant.parse("2026-12-02T00:00:00Z");

  @Test
  void 登録するとバージョン1になる() {
    Profile profile =
        Profile.register(
            new DisplayName("米山"),
            new Bio("# Hello"),
            new ProfileLinks(List.of()),
            new Career(List.of()),
            REGISTERED_AT);

    assertThat(profile.version()).isEqualTo(1);
    assertThat(profile.updatedAt()).isEqualTo(REGISTERED_AT);
  }

  @Test
  void 改めると元のプロフィールは変えずにバージョンを1つ上げた新しいプロフィールを返す() {
    Profile registered =
        Profile.register(
            new DisplayName("米山"),
            new Bio(""),
            new ProfileLinks(List.of()),
            new Career(List.of()),
            REGISTERED_AT);

    Profile revised =
        registered.revise(
            new DisplayName("Yoneyama"),
            new Bio("updated"),
            new ProfileLinks(List.of()),
            new Career(List.of()),
            REVISED_AT);

    assertThat(revised.version()).isEqualTo(2);
    assertThat(revised.name().value()).isEqualTo("Yoneyama");
    assertThat(revised.updatedAt()).isEqualTo(REVISED_AT);
    assertThat(registered.version()).isEqualTo(1);
    assertThat(registered.name().value()).isEqualTo("米山");
  }

  @Test
  void 文字列にしても中身を出さない() {
    Profile profile =
        Profile.register(
            new DisplayName("米山"),
            new Bio("秘密の自己紹介"),
            new ProfileLinks(List.of()),
            new Career(List.of()),
            REGISTERED_AT);

    assertThat(profile.toString()).doesNotContain("米山", "秘密の自己紹介");
  }
}

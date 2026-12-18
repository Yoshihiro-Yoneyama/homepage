package yoneyama.dev.homepage.application.profile;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.transaction.annotation.Transactional;
import yoneyama.dev.homepage.TestcontainersConfiguration;
import yoneyama.dev.homepage.application.profile.command.saveprofile.SaveProfile;
import yoneyama.dev.homepage.application.profile.command.saveprofile.SaveProfileInput;
import yoneyama.dev.homepage.application.profile.query.findprofile.FindProfile;
import yoneyama.dev.homepage.application.profile.query.findprofile.FindProfileOutput;
import yoneyama.dev.homepage.domain.InvalidValueException;
import yoneyama.dev.homepage.domain.VersionConflictException;

@SpringBootTest
@Import(TestcontainersConfiguration.class)
@Transactional
class ProfileUseCasesTests {

  @Autowired SaveProfile saveProfile;

  @Autowired FindProfile findProfile;

  @Test
  void 登録する前は見つからない() {
    assertThatThrownBy(findProfile::execute).isInstanceOf(ProfileNotFoundException.class);
  }

  @Test
  void 初めて保存するとバージョン1で登録され保存した内容を読み戻せる() {
    assertThat(saveProfile.execute(input(0, "米山")).version()).isEqualTo(1);

    FindProfileOutput profile = findProfile.execute();
    assertThat(profile.version()).isEqualTo(1);
    assertThat(profile.name()).isEqualTo("米山");
    assertThat(profile.bio()).isEqualTo("# 自己紹介");
    assertThat(profile.links())
        .containsExactly(
            new FindProfileOutput.Link("GitHub", "https://github.com/Yoshihiro-Yoneyama"));
    assertThat(profile.career())
        .containsExactly(
            new FindProfileOutput.CareerEntry(
                "2018-04", Optional.of("2021-03"), "前の会社", "エンジニア", "Java"),
            new FindProfileOutput.CareerEntry("2021-04", Optional.empty(), "今の会社", "リード", ""));
  }

  @Test
  void 保存し直すとバージョンが1つ上がる() {
    saveProfile.execute(input(0, "米山"));

    assertThat(saveProfile.execute(input(1, "Yoneyama")).version()).isEqualTo(2);
    assertThat(findProfile.execute().name()).isEqualTo("Yoneyama");
  }

  @Test
  void 画面が表示したあとに変わっていれば保存しない() {
    assertThatThrownBy(() -> saveProfile.execute(input(1, "米山")))
        .isInstanceOf(VersionConflictException.class);
    saveProfile.execute(input(0, "米山"));

    assertThatThrownBy(() -> saveProfile.execute(input(0, "別の画面")))
        .isInstanceOf(VersionConflictException.class);
    assertThat(findProfile.execute().name()).isEqualTo("米山");
  }

  @Test
  void 経歴の年月の形が違えば経歴の値の違反にする() {
    SaveProfileInput input =
        new SaveProfileInput(
            0,
            "米山",
            "",
            List.of(),
            List.of(new SaveProfileInput.CareerEntry("2021/04", Optional.empty(), "会社", "", "")));

    assertThatThrownBy(() -> saveProfile.execute(input))
        .isInstanceOfSatisfying(
            InvalidValueException.class, e -> assertThat(e.valueName()).isEqualTo("career"));
  }

  private static SaveProfileInput input(int expectedVersion, String name) {
    return new SaveProfileInput(
        expectedVersion,
        name,
        "# 自己紹介",
        List.of(new SaveProfileInput.Link("GitHub", "https://github.com/Yoshihiro-Yoneyama")),
        List.of(
            new SaveProfileInput.CareerEntry(
                "2018-04", Optional.of("2021-03"), "前の会社", "エンジニア", "Java"),
            new SaveProfileInput.CareerEntry("2021-04", Optional.empty(), "今の会社", "リード", "")));
  }
}

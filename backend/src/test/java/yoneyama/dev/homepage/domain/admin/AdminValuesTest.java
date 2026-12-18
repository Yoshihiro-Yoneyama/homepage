package yoneyama.dev.homepage.domain.admin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatNoException;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import yoneyama.dev.homepage.domain.InvalidValueException;

class AdminValuesTest {

  @Test
  void ログインIDは100文字まで() {
    assertThatNoException().isThrownBy(() -> new LoginId("a".repeat(100)));
    assertThatThrownBy(() -> new LoginId("a".repeat(101)))
        .isInstanceOfSatisfying(
            InvalidValueException.class, e -> assertThat(e.valueName()).isEqualTo("loginId"));
  }

  @ParameterizedTest
  @ValueSource(strings = {"", "  ", " admin", "admin "})
  void ログインIDは空や前後の空白を受け付けない(String value) {
    assertThatThrownBy(() -> new LoginId(value))
        .isInstanceOfSatisfying(
            InvalidValueException.class, e -> assertThat(e.valueName()).isEqualTo("loginId"));
  }

  @Test
  void パスワードのハッシュは空にできない() {
    assertThatThrownBy(() -> new PasswordHash(" "))
        .isInstanceOfSatisfying(
            InvalidValueException.class, e -> assertThat(e.valueName()).isEqualTo("passwordHash"));
  }

  @Test
  void パスワードのハッシュは文字列にしても中身を出さない() {
    assertThat(new PasswordHash("{bcrypt}secret-hash").toString()).doesNotContain("secret-hash");
  }
}

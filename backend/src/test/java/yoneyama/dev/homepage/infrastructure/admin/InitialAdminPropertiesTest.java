package yoneyama.dev.homepage.infrastructure.admin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;

class InitialAdminPropertiesTest {

  private static final String HASH = "{bcrypt}$2a$10$" + "a".repeat(53);

  @Test
  void ログインIDとハッシュがそろっていれば最初の管理者を作る() {
    assertThat(new InitialAdminProperties("admin", HASH).credentials())
        .hasValue(new InitialAdminProperties.Credentials("admin", HASH));
  }

  @Test
  void 両方が空なら最初の管理者を作らない() {
    assertThat(new InitialAdminProperties("", " ").credentials()).isEmpty();
    assertThat(new InitialAdminProperties(null, null).credentials()).isEmpty();
  }

  @Test
  void 片方だけでは起動できない() {
    assertThatThrownBy(() -> new InitialAdminProperties("admin", ""))
        .isInstanceOf(IllegalArgumentException.class);
    assertThatThrownBy(() -> new InitialAdminProperties("", HASH))
        .isInstanceOf(IllegalArgumentException.class);
  }

  @Test
  void bcryptのハッシュでなければ起動できない() {
    assertThatThrownBy(() -> new InitialAdminProperties("admin", "plain-password"))
        .isInstanceOf(IllegalArgumentException.class);
    assertThatThrownBy(() -> new InitialAdminProperties("admin", "$2a$10$" + "a".repeat(53)))
        .isInstanceOf(IllegalArgumentException.class);
    assertThatThrownBy(() -> new InitialAdminProperties("admin", "{noop}secret"))
        .isInstanceOf(IllegalArgumentException.class);
  }

  @Test
  void 文字列にしてもハッシュは出さない() {
    assertThat(new InitialAdminProperties("admin", HASH).toString()).doesNotContain(HASH);
    assertThat(new InitialAdminProperties.Credentials("admin", HASH).toString())
        .doesNotContain(HASH);
  }
}

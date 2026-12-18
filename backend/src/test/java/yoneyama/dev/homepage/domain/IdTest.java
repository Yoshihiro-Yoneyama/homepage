package yoneyama.dev.homepage.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.UUID;
import org.junit.jupiter.api.Test;

class IdTest {

  private static final String CANONICAL = "01a22916-1e8d-792d-bc48-b77efaa4ba3c";

  private static final class Sample implements Aggregate {}

  @Test
  void ofは正規の形の文字列からIDを作る() {
    assertThat(Id.<Sample>of(CANONICAL).value()).isEqualTo(UUID.fromString(CANONICAL));
  }

  @Test
  void ofは大文字の正規の形を受け付ける() {
    assertThat(Id.<Sample>of(CANONICAL.toUpperCase())).isEqualTo(Id.<Sample>of(CANONICAL));
  }

  @Test
  void ofは省略した形を受け付けない() {
    assertThatThrownBy(() -> Id.of("1-1-1-1-1"))
        .isInstanceOfSatisfying(
            InvalidValueException.class, e -> assertThat(e.valueName()).isEqualTo("id"));
  }

  @Test
  void ofはUUIDでない文字列を受け付けない() {
    assertThatThrownBy(() -> Id.of("not-a-uuid"))
        .isInstanceOfSatisfying(
            InvalidValueException.class, e -> assertThat(e.valueName()).isEqualTo("id"));
  }
}

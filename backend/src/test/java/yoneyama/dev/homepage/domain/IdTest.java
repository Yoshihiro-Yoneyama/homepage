package yoneyama.dev.homepage.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;

class IdTest {

  private static final class Sample implements Aggregate {
  }

  @Test
  void generateはUUIDv7を作る() {
    long before = System.currentTimeMillis();
    Id<Sample> id = Id.generate();
    long after = System.currentTimeMillis();

    assertThat(id.value().version()).isEqualTo(7);
    assertThat(id.value().variant()).isEqualTo(2);
    assertThat(id.value().getMostSignificantBits() >>> 16).isBetween(before, after);
  }

  @Test
  void generateは毎回違うIDを作る() {
    assertThat(Id.<Sample>generate()).isNotEqualTo(Id.<Sample>generate());
  }

  @Test
  void 文字列にしてから戻すと同じIDになる() {
    Id<Sample> id = Id.generate();

    assertThat(Id.<Sample>of(id.value().toString())).isEqualTo(id);
  }

  @Test
  void ofは大文字の正規の形を受け付ける() {
    Id<Sample> id = Id.generate();

    assertThat(Id.<Sample>of(id.value().toString().toUpperCase())).isEqualTo(id);
  }

  @Test
  void ofは省略した形を受け付けない() {
    assertThatThrownBy(() -> Id.of("1-1-1-1-1")).isInstanceOf(IllegalArgumentException.class);
  }

  @Test
  void ofはUUIDでない文字列を受け付けない() {
    assertThatThrownBy(() -> Id.of("not-a-uuid")).isInstanceOf(IllegalArgumentException.class);
  }
}

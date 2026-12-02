package yoneyama.dev.homepage.infrastructure;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import yoneyama.dev.homepage.domain.Aggregate;
import yoneyama.dev.homepage.domain.Id;

class UuidV7IdGeneratorTest {

  private static final class Sample implements Aggregate {
  }

  private final UuidV7IdGenerator generator = new UuidV7IdGenerator();

  @Test
  void generateはUUIDv7を作る() {
    long before = System.currentTimeMillis();
    Id<Sample> id = generator.generate();
    long after = System.currentTimeMillis();

    assertThat(id.value().version()).isEqualTo(7);
    assertThat(id.value().variant()).isEqualTo(2);
    assertThat(id.value().getMostSignificantBits() >>> 16).isBetween(before, after);
  }

  @Test
  void generateは毎回違うIDを作る() {
    assertThat(generator.<Sample>generate()).isNotEqualTo(generator.<Sample>generate());
  }

  @Test
  void 作ったIDは文字列にしてから戻しても同じになる() {
    Id<Sample> id = generator.generate();

    assertThat(Id.<Sample>of(id.value().toString())).isEqualTo(id);
  }
}

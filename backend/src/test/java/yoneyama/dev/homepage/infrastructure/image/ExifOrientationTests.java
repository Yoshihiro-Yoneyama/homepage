package yoneyama.dev.homepage.infrastructure.image;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Arrays;
import java.util.Random;
import org.junit.jupiter.api.Test;

class ExifOrientationTests {

  @Test
  void EXIFの向きの値を読む() {
    byte[] jpeg = TestImages.jpeg(8, 8);

    assertThat(ExifOrientation.of(TestImages.withExifOrientation(jpeg, 6)))
        .isEqualTo(ExifOrientation.ROTATE_90);
    assertThat(ExifOrientation.of(TestImages.withExifOrientation(jpeg, 8)))
        .isEqualTo(ExifOrientation.ROTATE_270);
    assertThat(ExifOrientation.of(jpeg)).isEqualTo(ExifOrientation.NORMAL);
  }

  @Test
  void 範囲外の値は向きの指定なしとして扱う() {
    byte[] jpeg = TestImages.jpeg(8, 8);

    assertThat(ExifOrientation.of(TestImages.withExifOrientation(jpeg, 0)))
        .isEqualTo(ExifOrientation.NORMAL);
    assertThat(ExifOrientation.of(TestImages.withExifOrientation(jpeg, 9)))
        .isEqualTo(ExifOrientation.NORMAL);
  }

  @Test
  void 壊れたデータでも例外を投げずに向きの指定なしとして扱う() {
    byte[] jpeg = TestImages.withExifOrientation(TestImages.jpeg(8, 8), 6);
    Random random = new Random(42);

    for (int length = 0; length < 60; length++) {
      assertThat(ExifOrientation.of(Arrays.copyOf(jpeg, length))).isNotNull();
    }
    for (int round = 0; round < 2_000; round++) {
      byte[] broken = Arrays.copyOf(jpeg, 60);
      broken[2 + random.nextInt(58)] = (byte) random.nextInt(256);
      assertThat(ExifOrientation.of(broken)).isNotNull();
    }
  }
}

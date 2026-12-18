package yoneyama.dev.homepage.infrastructure.image;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.awt.image.BufferedImage;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import yoneyama.dev.homepage.application.image.ImageProcessor.ProcessedImage;
import yoneyama.dev.homepage.application.image.ImageRejectedException;
import yoneyama.dev.homepage.application.image.ImageRejectedException.Reason;
import yoneyama.dev.homepage.domain.image.ImageFormat;

class JavaImageProcessorTests {

  private final JavaImageProcessor processor = new JavaImageProcessor();

  @Test
  void PNGはPNGのまま大きさを保つ() {
    ProcessedImage processed = processor.process(TestImages.png(40, 30));

    assertThat(processed.format()).isEqualTo(ImageFormat.PNG);
    assertThat(processed.width()).isEqualTo(40);
    assertThat(processed.height()).isEqualTo(30);
    assertThat(TestImages.decode(processed.content()).getWidth()).isEqualTo(40);
  }

  @Test
  void 幅が上限を超える画像は縦横比を保って縮める() {
    ProcessedImage processed = processor.process(TestImages.jpeg(3200, 1000));

    assertThat(processed.width()).isEqualTo(JavaImageProcessor.MAX_WIDTH);
    assertThat(processed.height()).isEqualTo(500);
  }

  @ParameterizedTest
  @CsvSource({
    "1, 80, 40, true, false",
    "3, 80, 40, false, true",
    "6, 40, 80, false, false",
    "8, 40, 80, true, true"
  })
  void EXIFの向きを反映してから書き出す(
      int orientation, int width, int height, boolean redAtLeft, boolean redAtBottom) {
    byte[] upload = TestImages.withExifOrientation(TestImages.jpeg(80, 40), orientation);

    ProcessedImage processed = processor.process(upload);

    assertThat(processed.width()).isEqualTo(width);
    assertThat(processed.height()).isEqualTo(height);
    BufferedImage image = TestImages.decode(processed.content());
    int x = redAtLeft ? 2 : width - 3;
    int y = redAtBottom ? height - 3 : 2;
    assertThat(isRed(image.getRGB(x, y))).isTrue();
  }

  @Test
  void 書き出した画像にはEXIFを残さない() {
    byte[] upload = TestImages.withExifOrientation(TestImages.jpeg(80, 40), 1);

    byte[] content = processor.process(upload).content();

    assertThat(contains(upload, "Exif")).isTrue();
    assertThat(contains(content, "Exif")).isFalse();
  }

  @Test
  void JPEGとPNG以外は受け付けない() {
    byte[] svg =
        "<svg xmlns=\"http://www.w3.org/2000/svg\"><script>alert(1)</script></svg>"
            .getBytes(StandardCharsets.UTF_8);
    byte[] gif = "GIF89a".getBytes(StandardCharsets.US_ASCII);

    assertRejected(svg, Reason.UNSUPPORTED_FORMAT);
    assertRejected(gif, Reason.UNSUPPORTED_FORMAT);
    assertRejected(new byte[0], Reason.UNSUPPORTED_FORMAT);
  }

  @Test
  void 途中で切れた画像は読めないとして断る() {
    byte[] jpeg = TestImages.jpeg(80, 40);

    assertRejected(Arrays.copyOf(jpeg, 40), Reason.UNREADABLE);
  }

  @Test
  void 画素数が上限を超える画像は展開する前に断る() {
    byte[] png = TestImages.png(1, 1);
    writeInt(png, 16, 20_000);
    writeInt(png, 20, 20_000);

    assertRejected(png, Reason.TOO_LARGE);
  }

  private void assertRejected(byte[] upload, Reason reason) {
    assertThatThrownBy(() -> processor.process(upload))
        .isInstanceOfSatisfying(
            ImageRejectedException.class, e -> assertThat(e.reason()).isEqualTo(reason));
  }

  private static boolean isRed(int rgb) {
    int red = rgb >> 16 & 0xFF;
    int green = rgb >> 8 & 0xFF;
    int blue = rgb & 0xFF;
    return red > 200 && green < 80 && blue < 80;
  }

  private static boolean contains(byte[] bytes, String text) {
    return new String(bytes, StandardCharsets.ISO_8859_1).contains(text);
  }

  private static void writeInt(byte[] bytes, int offset, int value) {
    bytes[offset] = (byte) (value >>> 24);
    bytes[offset + 1] = (byte) (value >>> 16);
    bytes[offset + 2] = (byte) (value >>> 8);
    bytes[offset + 3] = (byte) value;
  }
}

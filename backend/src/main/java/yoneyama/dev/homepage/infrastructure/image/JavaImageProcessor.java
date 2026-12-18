package yoneyama.dev.homepage.infrastructure.image;

import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.util.Arrays;
import java.util.Iterator;
import javax.imageio.IIOImage;
import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.ImageWriteParam;
import javax.imageio.ImageWriter;
import javax.imageio.stream.ImageInputStream;
import javax.imageio.stream.ImageOutputStream;
import javax.imageio.stream.MemoryCacheImageInputStream;
import javax.imageio.stream.MemoryCacheImageOutputStream;
import org.springframework.stereotype.Component;
import yoneyama.dev.homepage.application.image.ImageProcessor;
import yoneyama.dev.homepage.application.image.ImageRejectedException;
import yoneyama.dev.homepage.application.image.ImageRejectedException.Reason;
import yoneyama.dev.homepage.domain.image.ImageFormat;

@Component
public class JavaImageProcessor implements ImageProcessor {

  static final int MAX_WIDTH = 1600;
  static final long MAX_PIXELS = 40_000_000L;
  private static final float JPEG_QUALITY = 0.85f;
  private static final byte[] JPEG_SIGNATURE = {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF};
  private static final byte[] PNG_SIGNATURE = {(byte) 0x89, 'P', 'N', 'G', '\r', '\n', 0x1A, '\n'};

  @Override
  public ProcessedImage process(byte[] upload) {
    ImageFormat format = detect(upload);
    BufferedImage decoded = decode(upload, format);
    ExifOrientation orientation =
        format == ImageFormat.JPEG ? ExifOrientation.of(upload) : ExifOrientation.NORMAL;
    BufferedImage upright = orient(decoded, orientation, format);
    BufferedImage resized = resize(upright, format);
    return new ProcessedImage(
        format, resized.getWidth(), resized.getHeight(), encode(resized, format));
  }

  private static ImageFormat detect(byte[] upload) {
    if (startsWith(upload, JPEG_SIGNATURE)) {
      return ImageFormat.JPEG;
    }
    if (startsWith(upload, PNG_SIGNATURE)) {
      return ImageFormat.PNG;
    }
    throw new ImageRejectedException(Reason.UNSUPPORTED_FORMAT);
  }

  private static BufferedImage decode(byte[] upload, ImageFormat format) {
    ImageReader reader = only(ImageIO.getImageReadersByFormatName(format.extension()));
    try (ImageInputStream input =
        new MemoryCacheImageInputStream(new ByteArrayInputStream(upload))) {
      reader.setInput(input, true, true);
      long pixels = (long) reader.getWidth(0) * reader.getHeight(0);
      if (pixels > MAX_PIXELS) {
        throw new ImageRejectedException(Reason.TOO_LARGE);
      }
      return reader.read(0);
    } catch (IOException | RuntimeException e) {
      if (e instanceof ImageRejectedException rejected) {
        throw rejected;
      }
      throw new ImageRejectedException(Reason.UNREADABLE, e);
    } finally {
      reader.dispose();
    }
  }

  private static BufferedImage orient(
      BufferedImage source, ExifOrientation orientation, ImageFormat format) {
    if (orientation == ExifOrientation.NORMAL && source.getType() == targetType(source, format)) {
      return source;
    }
    int width = orientation.swapsSides() ? source.getHeight() : source.getWidth();
    int height = orientation.swapsSides() ? source.getWidth() : source.getHeight();
    BufferedImage target = new BufferedImage(width, height, targetType(source, format));
    Graphics2D graphics = target.createGraphics();
    try {
      graphics.drawImage(
          source, orientation.transform(source.getWidth(), source.getHeight()), null);
    } finally {
      graphics.dispose();
    }
    return target;
  }

  private static BufferedImage resize(BufferedImage source, ImageFormat format) {
    BufferedImage current = source;
    while (current.getWidth() > MAX_WIDTH) {
      int width = Math.max(MAX_WIDTH, current.getWidth() / 2);
      int height =
          Math.max(1, Math.round((float) current.getHeight() * width / current.getWidth()));
      BufferedImage smaller = new BufferedImage(width, height, targetType(current, format));
      Graphics2D graphics = smaller.createGraphics();
      try {
        graphics.setRenderingHint(
            RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BILINEAR);
        graphics.setRenderingHint(
            RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY);
        graphics.drawImage(current, 0, 0, width, height, null);
      } finally {
        graphics.dispose();
      }
      current = smaller;
    }
    return current;
  }

  private static int targetType(BufferedImage source, ImageFormat format) {
    return format == ImageFormat.PNG && source.getColorModel().hasAlpha()
        ? BufferedImage.TYPE_INT_ARGB
        : BufferedImage.TYPE_INT_RGB;
  }

  private static byte[] encode(BufferedImage image, ImageFormat format) {
    ImageWriter writer = only(ImageIO.getImageWritersByFormatName(format.extension()));
    ByteArrayOutputStream bytes = new ByteArrayOutputStream();
    try (ImageOutputStream output = new MemoryCacheImageOutputStream(bytes)) {
      writer.setOutput(output);
      ImageWriteParam parameters = writer.getDefaultWriteParam();
      if (format == ImageFormat.JPEG) {
        parameters.setCompressionMode(ImageWriteParam.MODE_EXPLICIT);
        parameters.setCompressionQuality(JPEG_QUALITY);
      }
      writer.write(null, new IIOImage(image, null, null), parameters);
    } catch (IOException e) {
      throw new UncheckedIOException(e);
    } finally {
      writer.dispose();
    }
    return bytes.toByteArray();
  }

  private static <T> T only(Iterator<T> candidates) {
    if (!candidates.hasNext()) {
      throw new IllegalStateException("ImageIO に必要な読み書きの実装がありません");
    }
    return candidates.next();
  }

  private static boolean startsWith(byte[] bytes, byte[] prefix) {
    return bytes.length >= prefix.length
        && Arrays.equals(bytes, 0, prefix.length, prefix, 0, prefix.length);
  }
}

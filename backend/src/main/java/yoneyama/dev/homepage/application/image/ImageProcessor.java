package yoneyama.dev.homepage.application.image;

import yoneyama.dev.homepage.domain.image.ImageFormat;

public interface ImageProcessor {

  ProcessedImage process(byte[] upload);

  record ProcessedImage(ImageFormat format, int width, int height, byte[] content) {
  }
}

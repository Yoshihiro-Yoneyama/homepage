package yoneyama.dev.homepage.application.image;

import yoneyama.dev.homepage.domain.image.ImageName;

public interface ImageStorage {

  void store(ImageName name, byte[] content);
}

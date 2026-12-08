package yoneyama.dev.homepage.domain.image;

import java.time.Instant;
import java.util.Objects;

public record Image(ImageName name, int width, int height, int byteSize, Instant createdAt) {

  public Image {
    Objects.requireNonNull(name, "name");
    Objects.requireNonNull(createdAt, "createdAt");
    if (width < 1 || height < 1 || byteSize < 1) {
      throw new IllegalArgumentException("画像の幅、高さ、大きさは 1 以上にします");
    }
  }
}

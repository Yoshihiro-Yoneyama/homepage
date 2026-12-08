package yoneyama.dev.homepage.application.image.command.uploadimage;

import java.util.Objects;

public record UploadImageInput(byte[] content) {

  public UploadImageInput {
    Objects.requireNonNull(content, "content");
  }

  @Override
  public String toString() {
    return "UploadImageInput[content=%d bytes]".formatted(content.length);
  }
}

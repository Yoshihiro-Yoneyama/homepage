package yoneyama.dev.homepage.application.image.command.uploadimage;

import java.util.Objects;

public record UploadImageOutput(String fileName, int width, int height) {

  public UploadImageOutput {
    Objects.requireNonNull(fileName, "fileName");
  }
}

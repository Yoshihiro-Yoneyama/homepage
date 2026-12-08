package yoneyama.dev.homepage.infrastructure.image;

import java.nio.file.Path;
import java.util.Objects;
import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties("homepage.images")
public record ImageProperties(Path directory) {

  public ImageProperties {
    Objects.requireNonNull(directory, "homepage.images.directory");
  }
}

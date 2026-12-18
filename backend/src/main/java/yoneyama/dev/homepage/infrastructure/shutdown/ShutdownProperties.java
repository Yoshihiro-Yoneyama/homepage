package yoneyama.dev.homepage.infrastructure.shutdown;

import java.time.Duration;
import java.util.Objects;
import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties("homepage.shutdown")
public record ShutdownProperties(Duration drainDelay) {

  public ShutdownProperties {
    Objects.requireNonNull(drainDelay, "homepage.shutdown.drain-delay");
    if (drainDelay.isNegative()) {
      throw new IllegalArgumentException(
          "homepage.shutdown.drain-delay must not be negative: " + drainDelay);
    }
  }
}

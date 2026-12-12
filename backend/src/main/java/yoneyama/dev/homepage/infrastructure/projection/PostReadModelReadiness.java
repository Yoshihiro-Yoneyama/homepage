package yoneyama.dev.homepage.infrastructure.projection;

import lombok.RequiredArgsConstructor;
import org.springframework.boot.health.contributor.Health;
import org.springframework.boot.health.contributor.HealthIndicator;
import org.springframework.stereotype.Component;
import yoneyama.dev.homepage.application.post.projection.checkpostreadmodelbuilt.CheckPostReadModelBuilt;

@Component("postReadModel")
@RequiredArgsConstructor
public class PostReadModelReadiness implements HealthIndicator {

  private final CheckPostReadModelBuilt checkPostReadModelBuilt;
  private volatile boolean built;

  @Override
  public Health health() {
    if (!built && checkPostReadModelBuilt.execute().built()) {
      built = true;
    }
    return built ? Health.up().build() : Health.outOfService().build();
  }
}

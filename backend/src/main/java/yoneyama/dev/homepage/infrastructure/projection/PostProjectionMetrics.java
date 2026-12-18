package yoneyama.dev.homepage.infrastructure.projection;

import io.micrometer.core.instrument.Gauge;
import io.micrometer.core.instrument.MeterRegistry;
import io.micrometer.core.instrument.binder.MeterBinder;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import yoneyama.dev.homepage.application.post.projection.checkpostprojectionhalted.CheckPostProjectionHalted;

@Component
@RequiredArgsConstructor
public class PostProjectionMetrics implements MeterBinder {

  private final CheckPostProjectionHalted checkPostProjectionHalted;

  @Override
  public void bindTo(MeterRegistry registry) {
    Gauge.builder(
            "homepage.projection.halted",
            checkPostProjectionHalted,
            useCase -> useCase.execute().halted() ? 1 : 0)
        .description("1 while the projection is halted on an event it could not process")
        .tag("projection", "posts")
        .register(registry);
  }
}

package yoneyama.dev.homepage.infrastructure.projection;

import io.micrometer.core.instrument.Gauge;
import io.micrometer.core.instrument.MeterRegistry;
import io.micrometer.core.instrument.binder.MeterBinder;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import yoneyama.dev.homepage.application.post.projection.checkpostprojectionhalted.CheckPostProjectionHalted;

@Slf4j
@Component
@RequiredArgsConstructor
public class PostProjectionMetrics implements MeterBinder {

  private final CheckPostProjectionHalted checkPostProjectionHalted;
  private volatile boolean halted;

  @Override
  public void bindTo(MeterRegistry registry) {
    Gauge.builder("homepage.projection.halted", this, metrics -> metrics.halted ? 1 : 0)
        .description("1 while the projection is halted on an event it could not process")
        .tag("projection", "posts")
        .register(registry);
  }

  @Scheduled(
      initialDelayString = "${homepage.projection.polling-interval}",
      fixedDelayString = "${homepage.projection.polling-interval}")
  void refresh() {
    try {
      halted = checkPostProjectionHalted.execute().halted();
    } catch (RuntimeException e) {
      log.warn("プロジェクションが止まっているかを DB で確かめられないため、前の値のまま出します: {}", e.toString());
    }
  }
}

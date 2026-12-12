package yoneyama.dev.homepage.infrastructure.shutdown;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.availability.AvailabilityChangeEvent;
import org.springframework.boot.availability.ReadinessState;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.context.SmartLifecycle;
import org.springframework.stereotype.Component;

@Component
@EnableConfigurationProperties(ShutdownProperties.class)
@RequiredArgsConstructor
@Slf4j
public class ShutdownDrain implements SmartLifecycle {

  private final ApplicationEventPublisher publisher;
  private final ShutdownProperties properties;
  private volatile boolean running;

  @Override
  public void start() {
    running = true;
  }

  @Override
  public void stop() {
    AvailabilityChangeEvent.publish(publisher, this, ReadinessState.REFUSING_TRAFFIC);
    log.info("止める前に {} 待ち、振り分け先から外れるのを待ちます", properties.drainDelay());
    try {
      Thread.sleep(properties.drainDelay());
    } catch (InterruptedException e) {
      Thread.currentThread().interrupt();
    } finally {
      running = false;
    }
  }

  @Override
  public boolean isRunning() {
    return running;
  }
}

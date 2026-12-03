package yoneyama.dev.homepage.infrastructure.command;

import java.util.Objects;
import org.jooq.JSONB;

record SerializedEvent(String type, int version, JSONB payload) {

  SerializedEvent {
    Objects.requireNonNull(type, "type");
    Objects.requireNonNull(payload, "payload");
  }
}

package yoneyama.dev.homepage.application.publisher.query.findpublisher;

import java.time.Instant;
import java.util.Objects;
import java.util.Optional;

public record FindPublisherOutput(
    int version,
    String name,
    Optional<String> address,
    String phone,
    String email,
    String siren,
    Optional<String> vatNumber,
    Instant updatedAt) {

  public FindPublisherOutput {
    Objects.requireNonNull(name, "name");
    Objects.requireNonNull(address, "address");
    Objects.requireNonNull(phone, "phone");
    Objects.requireNonNull(email, "email");
    Objects.requireNonNull(siren, "siren");
    Objects.requireNonNull(vatNumber, "vatNumber");
    Objects.requireNonNull(updatedAt, "updatedAt");
  }

  @Override
  public String toString() {
    return "FindPublisherOutput[version=%d]".formatted(version);
  }
}

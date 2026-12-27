package yoneyama.dev.homepage.presentation.publisher;

import java.time.Instant;
import org.jspecify.annotations.Nullable;
import yoneyama.dev.homepage.application.publisher.query.findpublisher.FindPublisherOutput;

public record PublisherResponse(
    String name,
    @Nullable String address,
    String phone,
    String email,
    String siren,
    @Nullable String vatNumber,
    Instant updatedAt) {

  static PublisherResponse from(FindPublisherOutput publisher) {
    return new PublisherResponse(
        publisher.name(),
        publisher.address().orElse(null),
        publisher.phone(),
        publisher.email(),
        publisher.siren(),
        publisher.vatNumber().orElse(null),
        publisher.updatedAt());
  }
}

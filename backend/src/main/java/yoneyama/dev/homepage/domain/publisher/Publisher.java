package yoneyama.dev.homepage.domain.publisher;

import java.time.Instant;
import java.util.Objects;
import yoneyama.dev.homepage.domain.Aggregate;

public final class Publisher implements Aggregate {

  private final int version;
  private final PublisherDetails details;
  private final Instant updatedAt;

  public Publisher(int version, PublisherDetails details, Instant updatedAt) {
    if (version < 1) {
      throw new IllegalArgumentException("バージョンは 1 以上にします");
    }
    this.version = version;
    this.details = Objects.requireNonNull(details, "details");
    this.updatedAt = Objects.requireNonNull(updatedAt, "updatedAt");
  }

  public static Publisher register(PublisherDetails details, Instant now) {
    return new Publisher(1, details, now);
  }

  public Publisher revise(PublisherDetails details, Instant now) {
    return new Publisher(version + 1, details, now);
  }

  public int version() {
    return version;
  }

  public PublisherDetails details() {
    return details;
  }

  public Instant updatedAt() {
    return updatedAt;
  }

  @Override
  public String toString() {
    return "Publisher[version=%d]".formatted(version);
  }
}

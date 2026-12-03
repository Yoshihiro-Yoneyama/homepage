package yoneyama.dev.homepage.domain;

import java.util.Objects;
import java.util.UUID;

@SuppressWarnings("unused")
public record Id<A extends Aggregate>(UUID value) {

  public Id {
    Objects.requireNonNull(value, "value");
  }

  public static <A extends Aggregate> Id<A> of(String value) {
    UUID uuid = parseUuid(value);
    if (!uuid.toString().equalsIgnoreCase(value)) {
      throw invalid();
    }
    return new Id<>(uuid);
  }

  private static UUID parseUuid(String value) {
    try {
      return UUID.fromString(value);
    } catch (IllegalArgumentException e) {
      throw invalid();
    }
  }

  private static InvalidValueException invalid() {
    return new InvalidValueException("id", "UUID の正規の形ではありません");
  }
}

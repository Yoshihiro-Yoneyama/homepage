package yoneyama.dev.homepage.domain;

import java.util.Objects;
import java.util.UUID;

@SuppressWarnings("unused")
public record Id<A extends Aggregate>(UUID value) {

  public Id {
    Objects.requireNonNull(value, "value");
  }

  public static <A extends Aggregate> Id<A> of(String value) {
    UUID uuid = UUID.fromString(value);
    if (!uuid.toString().equalsIgnoreCase(value)) {
      throw new IllegalArgumentException("UUID の正規の形ではありません");
    }
    return new Id<>(uuid);
  }
}

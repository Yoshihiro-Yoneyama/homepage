package yoneyama.dev.homepage.domain;

import java.security.SecureRandom;
import java.util.Objects;
import java.util.UUID;

@SuppressWarnings("unused")
public record Id<A extends Aggregate>(UUID value) {

  private static final SecureRandom RANDOM = new SecureRandom();
  private static final int UNIX_MILLIS_SHIFT = 16;
  private static final long VERSION_7 = 0x7000L;
  private static final int RAND_A_MASK = 0x0FFF;
  private static final long VARIANT_RFC_9562 = 0x8000_0000_0000_0000L;
  private static final long RAND_B_MASK = 0x3FFF_FFFF_FFFF_FFFFL;

  public Id {
    Objects.requireNonNull(value, "value");
  }

  public static <A extends Aggregate> Id<A> generate() {
    long unixMillis = System.currentTimeMillis();
    long mostSignificant = (unixMillis << UNIX_MILLIS_SHIFT) | VERSION_7 | (RANDOM.nextInt() & RAND_A_MASK);
    long leastSignificant = VARIANT_RFC_9562 | (RANDOM.nextLong() & RAND_B_MASK);
    return new Id<>(new UUID(mostSignificant, leastSignificant));
  }

  public static <A extends Aggregate> Id<A> of(String value) {
    UUID uuid = UUID.fromString(value);
    if (!uuid.toString().equalsIgnoreCase(value)) {
      throw new IllegalArgumentException("UUID の正規の形ではありません");
    }
    return new Id<>(uuid);
  }
}

package yoneyama.dev.homepage.infrastructure;

import java.security.SecureRandom;
import java.util.UUID;
import org.springframework.stereotype.Component;
import yoneyama.dev.homepage.domain.Aggregate;
import yoneyama.dev.homepage.domain.Id;
import yoneyama.dev.homepage.domain.IdGenerator;

@Component
public class UuidV7IdGenerator implements IdGenerator {

  private static final int UNIX_MILLIS_SHIFT = 16;
  private static final long VERSION_7 = 0x7000L;
  private static final int RAND_A_MASK = 0x0FFF;
  private static final long VARIANT_RFC_9562 = 0x8000_0000_0000_0000L;
  private static final long RAND_B_MASK = 0x3FFF_FFFF_FFFF_FFFFL;

  private final SecureRandom random = new SecureRandom();

  @Override
  public <A extends Aggregate> Id<A> generate() {
    long unixMillis = System.currentTimeMillis();
    long mostSignificant =
        (unixMillis << UNIX_MILLIS_SHIFT) | VERSION_7 | (random.nextInt() & RAND_A_MASK);
    long leastSignificant = VARIANT_RFC_9562 | (random.nextLong() & RAND_B_MASK);
    return new Id<>(new UUID(mostSignificant, leastSignificant));
  }
}

package yoneyama.dev.homepage.application.image;

import java.util.Objects;
import org.jspecify.annotations.Nullable;

public class ImageRejectedException extends RuntimeException {

  public enum Reason {
    UNSUPPORTED_FORMAT,
    UNREADABLE,
    TOO_LARGE
  }

  private final Reason reason;

  public ImageRejectedException(Reason reason) {
    this(reason, null);
  }

  public ImageRejectedException(Reason reason, @Nullable Throwable cause) {
    super(Objects.requireNonNull(reason, "reason").name(), cause);
    this.reason = reason;
  }

  public Reason reason() {
    return reason;
  }
}

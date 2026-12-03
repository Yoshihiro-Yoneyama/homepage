package yoneyama.dev.homepage.domain.post;

public class PostRuleViolationException extends IllegalStateException {

  public enum Reason {
    SLUG_LOCKED,
    NOT_PUBLISHED,
    DELETED
  }

  private final Reason reason;

  public PostRuleViolationException(Reason reason, String message) {
    super(message);
    this.reason = reason;
  }

  public Reason reason() {
    return reason;
  }
}

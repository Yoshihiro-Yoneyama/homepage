package yoneyama.dev.homepage.application.error;

import java.util.Optional;
import yoneyama.dev.homepage.application.post.command.PostNotFoundException;
import yoneyama.dev.homepage.domain.InvalidValueException;
import yoneyama.dev.homepage.domain.VersionConflictException;
import yoneyama.dev.homepage.domain.post.DuplicateSlugException;
import yoneyama.dev.homepage.domain.post.PostRuleViolationException;

public final class UseCaseFailures {

  private UseCaseFailures() {
  }

  public static Optional<UseCaseFailure> classify(Throwable throwable) {
    return switch (throwable) {
      case InvalidValueException invalid -> Optional.of(new UseCaseFailure(UseCaseFailureKind.VALUE_INVALID, Optional.of(invalid.valueName())));
      case PostNotFoundException _ -> Optional.of(UseCaseFailure.of(UseCaseFailureKind.POST_NOT_FOUND));
      case DuplicateSlugException _ -> Optional.of(UseCaseFailure.of(UseCaseFailureKind.POST_SLUG_DUPLICATED));
      case VersionConflictException _ -> Optional.of(UseCaseFailure.of(UseCaseFailureKind.VERSION_CONFLICT));
      case PostRuleViolationException violation -> Optional.of(UseCaseFailure.of(switch (violation.reason()) {
        case SLUG_LOCKED -> UseCaseFailureKind.POST_SLUG_LOCKED;
        case NOT_PUBLISHED -> UseCaseFailureKind.POST_NOT_PUBLISHED;
        case DELETED -> UseCaseFailureKind.POST_DELETED;
      }));
      default -> Optional.empty();
    };
  }
}

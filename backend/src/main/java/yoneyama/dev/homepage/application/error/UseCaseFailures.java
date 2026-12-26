package yoneyama.dev.homepage.application.error;

import java.util.Optional;
import yoneyama.dev.homepage.application.image.ImageRejectedException;
import yoneyama.dev.homepage.application.post.PostNotFoundException;
import yoneyama.dev.homepage.application.post.query.ReadModelNotReadyException;
import yoneyama.dev.homepage.application.post.query.ReadModelStatus;
import yoneyama.dev.homepage.application.profile.ProfileNotFoundException;
import yoneyama.dev.homepage.application.publisher.PublisherNotFoundException;
import yoneyama.dev.homepage.domain.InvalidValueException;
import yoneyama.dev.homepage.domain.VersionConflictException;
import yoneyama.dev.homepage.domain.post.DuplicateSlugException;
import yoneyama.dev.homepage.domain.post.PostRuleViolationException;
import yoneyama.dev.homepage.domain.post.PostRuleViolationException.Reason;

public final class UseCaseFailures {

  private UseCaseFailures() {}

  public static Optional<UseCaseFailure> classify(Throwable throwable) {
    return switch (throwable) {
      case InvalidValueException invalid ->
          Optional.of(
              new UseCaseFailure(
                  UseCaseFailureKind.VALUE_INVALID, Optional.of(invalid.valueName())));
      case PostNotFoundException _ ->
          Optional.of(UseCaseFailure.of(UseCaseFailureKind.POST_NOT_FOUND));
      case ProfileNotFoundException _ ->
          Optional.of(UseCaseFailure.of(UseCaseFailureKind.PROFILE_NOT_FOUND));
      case PublisherNotFoundException _ ->
          Optional.of(UseCaseFailure.of(UseCaseFailureKind.PUBLISHER_NOT_FOUND));
      case DuplicateSlugException _ ->
          Optional.of(UseCaseFailure.of(UseCaseFailureKind.POST_SLUG_DUPLICATED));
      case VersionConflictException _ ->
          Optional.of(UseCaseFailure.of(UseCaseFailureKind.VERSION_CONFLICT));
      case PostRuleViolationException violation ->
          Optional.of(UseCaseFailure.of(kindOf(violation.reason())));
      case ReadModelNotReadyException notReady ->
          Optional.of(UseCaseFailure.of(kindOf(notReady.status())));
      case ImageRejectedException rejected ->
          Optional.of(UseCaseFailure.of(kindOf(rejected.reason())));
      default -> Optional.empty();
    };
  }

  private static UseCaseFailureKind kindOf(ReadModelStatus status) {
    return switch (status) {
      case LAGGING -> UseCaseFailureKind.READ_MODEL_LAGGING;
      case HALTED -> UseCaseFailureKind.READ_MODEL_HALTED;
      case CAUGHT_UP -> throw new IllegalArgumentException("追いついているときは失敗ではありません");
    };
  }

  private static UseCaseFailureKind kindOf(ImageRejectedException.Reason reason) {
    return switch (reason) {
      case UNSUPPORTED_FORMAT -> UseCaseFailureKind.IMAGE_FORMAT_UNSUPPORTED;
      case UNREADABLE -> UseCaseFailureKind.IMAGE_UNREADABLE;
      case TOO_LARGE -> UseCaseFailureKind.IMAGE_TOO_LARGE;
    };
  }

  private static UseCaseFailureKind kindOf(Reason reason) {
    return switch (reason) {
      case SLUG_LOCKED -> UseCaseFailureKind.POST_SLUG_LOCKED;
      case NOT_PUBLISHED -> UseCaseFailureKind.POST_NOT_PUBLISHED;
      case DELETED -> UseCaseFailureKind.POST_DELETED;
    };
  }
}

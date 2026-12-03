package yoneyama.dev.homepage.application.error;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Optional;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;
import yoneyama.dev.homepage.application.post.command.PostNotFoundException;
import yoneyama.dev.homepage.domain.Id;
import yoneyama.dev.homepage.domain.InvalidValueException;
import yoneyama.dev.homepage.domain.VersionConflictException;
import yoneyama.dev.homepage.domain.post.DuplicateSlugException;
import yoneyama.dev.homepage.domain.post.Post;
import yoneyama.dev.homepage.domain.post.PostRuleViolationException;
import yoneyama.dev.homepage.domain.post.PostRuleViolationException.Reason;
import yoneyama.dev.homepage.domain.post.Slug;

class UseCaseFailuresTest {

  private static final Id<Post> ID = Id.of("01a22916-1e8d-792d-bc48-b77efaa4ba3c");

  static Stream<Arguments> domainExceptions() {
    return Stream.of(
        Arguments.of(new PostNotFoundException(), UseCaseFailureKind.POST_NOT_FOUND),
        Arguments.of(new DuplicateSlugException(new Slug("taken")), UseCaseFailureKind.POST_SLUG_DUPLICATED),
        Arguments.of(new VersionConflictException(ID, 1, 2), UseCaseFailureKind.VERSION_CONFLICT),
        Arguments.of(new PostRuleViolationException(Reason.SLUG_LOCKED, "m"), UseCaseFailureKind.POST_SLUG_LOCKED),
        Arguments.of(new PostRuleViolationException(Reason.NOT_PUBLISHED, "m"), UseCaseFailureKind.POST_NOT_PUBLISHED),
        Arguments.of(new PostRuleViolationException(Reason.DELETED, "m"), UseCaseFailureKind.POST_DELETED));
  }

  @ParameterizedTest
  @MethodSource("domainExceptions")
  void domainの例外を失敗の種類に分類する(RuntimeException exception, UseCaseFailureKind kind) {
    assertThat(UseCaseFailures.classify(exception)).hasValue(UseCaseFailure.of(kind));
  }

  @Test
  void 値の制約の違反は値の名前を持つ() {
    assertThat(UseCaseFailures.classify(new InvalidValueException("title", "m")))
        .hasValue(new UseCaseFailure(UseCaseFailureKind.VALUE_INVALID, Optional.of("title")));
  }

  @Test
  void domain以外の例外は分類しない() {
    assertThat(UseCaseFailures.classify(new IllegalArgumentException("Invalid UUID string: secret"))).isEmpty();
    assertThat(UseCaseFailures.classify(new IllegalStateException("m"))).isEmpty();
    assertThat(UseCaseFailures.classify(new RuntimeException("m"))).isEmpty();
  }
}

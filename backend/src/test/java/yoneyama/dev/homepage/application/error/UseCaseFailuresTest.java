package yoneyama.dev.homepage.application.error;

import static org.assertj.core.api.Assertions.assertThat;

import com.tngtech.archunit.core.domain.JavaClass;
import com.tngtech.archunit.core.importer.ClassFileImporter;
import com.tngtech.archunit.core.importer.ImportOption;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.MethodSource;
import yoneyama.dev.homepage.application.image.ImageRejectedException;
import yoneyama.dev.homepage.application.post.PostNotFoundException;
import yoneyama.dev.homepage.application.post.query.ReadModelNotReadyException;
import yoneyama.dev.homepage.application.post.query.ReadModelStatus;
import yoneyama.dev.homepage.application.profile.ProfileNotFoundException;
import yoneyama.dev.homepage.application.publisher.PublisherNotFoundException;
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

  private static final List<Classification> CLASSIFIED =
      List.of(
          new Classification(
              new InvalidValueException("title", "m"),
              new UseCaseFailure(UseCaseFailureKind.VALUE_INVALID, Optional.of("title"))),
          new Classification(
              new PostNotFoundException(), UseCaseFailure.of(UseCaseFailureKind.POST_NOT_FOUND)),
          new Classification(
              new ProfileNotFoundException(),
              UseCaseFailure.of(UseCaseFailureKind.PROFILE_NOT_FOUND)),
          new Classification(
              new PublisherNotFoundException(),
              UseCaseFailure.of(UseCaseFailureKind.PUBLISHER_NOT_FOUND)),
          new Classification(
              new DuplicateSlugException(new Slug("taken")),
              UseCaseFailure.of(UseCaseFailureKind.POST_SLUG_DUPLICATED)),
          new Classification(
              new VersionConflictException(ID, 1, 2),
              UseCaseFailure.of(UseCaseFailureKind.VERSION_CONFLICT)),
          new Classification(
              new PostRuleViolationException(Reason.SLUG_LOCKED, "m"),
              UseCaseFailure.of(UseCaseFailureKind.POST_SLUG_LOCKED)),
          new Classification(
              new PostRuleViolationException(Reason.NOT_PUBLISHED, "m"),
              UseCaseFailure.of(UseCaseFailureKind.POST_NOT_PUBLISHED)),
          new Classification(
              new PostRuleViolationException(Reason.DELETED, "m"),
              UseCaseFailure.of(UseCaseFailureKind.POST_DELETED)),
          new Classification(
              new ReadModelNotReadyException(ReadModelStatus.LAGGING),
              UseCaseFailure.of(UseCaseFailureKind.READ_MODEL_LAGGING)),
          new Classification(
              new ReadModelNotReadyException(ReadModelStatus.HALTED),
              UseCaseFailure.of(UseCaseFailureKind.READ_MODEL_HALTED)),
          new Classification(
              new ImageRejectedException(ImageRejectedException.Reason.UNSUPPORTED_FORMAT),
              UseCaseFailure.of(UseCaseFailureKind.IMAGE_FORMAT_UNSUPPORTED)),
          new Classification(
              new ImageRejectedException(ImageRejectedException.Reason.UNREADABLE),
              UseCaseFailure.of(UseCaseFailureKind.IMAGE_UNREADABLE)),
          new Classification(
              new ImageRejectedException(ImageRejectedException.Reason.TOO_LARGE),
              UseCaseFailure.of(UseCaseFailureKind.IMAGE_TOO_LARGE)));

  private static final Set<Class<? extends Throwable>> INTENTIONALLY_UNCLASSIFIED = Set.of();

  private record Classification(RuntimeException exception, UseCaseFailure expected) {}

  static Stream<Classification> classified() {
    return CLASSIFIED.stream();
  }

  @ParameterizedTest
  @MethodSource("classified")
  void domainとapplicationの例外を失敗の種類に分類する(Classification classification) {
    assertThat(UseCaseFailures.classify(classification.exception()))
        .hasValue(classification.expected());
  }

  @Test
  void domainとapplicationの例外はすべて分類の対象になっている() {
    Set<String> exceptionsInCode =
        new ClassFileImporter()
                .withImportOption(ImportOption.Predefined.DO_NOT_INCLUDE_TESTS)
                .importPackages("yoneyama.dev.homepage.domain", "yoneyama.dev.homepage.application")
                .stream()
                .filter(javaClass -> javaClass.isAssignableTo(Throwable.class))
                .map(JavaClass::getName)
                .collect(Collectors.toSet());
    Set<String> covered =
        Stream.concat(
                CLASSIFIED.stream().map(classification -> classification.exception().getClass()),
                INTENTIONALLY_UNCLASSIFIED.stream())
            .map(Class::getName)
            .collect(Collectors.toSet());

    assertThat(exceptionsInCode).isNotEmpty();
    assertThat(covered).as("テストの対応に、存在しない例外がある").isSubsetOf(exceptionsInCode);
    assertThat(exceptionsInCode)
        .as("分類の対応がない例外がある。UseCaseFailures.classify とこのテストに足す")
        .isSubsetOf(covered);
  }

  @Test
  void domain以外の例外は分類しない() {
    assertThat(
            UseCaseFailures.classify(new IllegalArgumentException("Invalid UUID string: secret")))
        .isEmpty();
    assertThat(UseCaseFailures.classify(new IllegalStateException("m"))).isEmpty();
    assertThat(UseCaseFailures.classify(new RuntimeException("m"))).isEmpty();
  }
}

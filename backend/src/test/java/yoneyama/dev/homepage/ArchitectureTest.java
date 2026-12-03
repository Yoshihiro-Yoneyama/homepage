package yoneyama.dev.homepage;

import static com.tngtech.archunit.core.domain.JavaCall.Predicates.target;
import static com.tngtech.archunit.core.domain.JavaClass.Predicates.resideInAPackage;
import static com.tngtech.archunit.core.domain.properties.HasName.Predicates.name;
import static com.tngtech.archunit.core.domain.properties.HasOwner.Predicates.With.owner;
import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.classes;
import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.noClasses;

import com.tngtech.archunit.core.domain.JavaClass;
import com.tngtech.archunit.core.importer.ImportOption;
import com.tngtech.archunit.junit.AnalyzeClasses;
import com.tngtech.archunit.junit.ArchTest;
import com.tngtech.archunit.lang.ArchCondition;
import com.tngtech.archunit.lang.ArchRule;
import com.tngtech.archunit.lang.ConditionEvents;
import com.tngtech.archunit.lang.SimpleConditionEvent;
import java.security.SecureRandom;
import java.time.Clock;
import java.util.Random;
import java.util.UUID;
import java.util.concurrent.ThreadLocalRandom;
import org.jspecify.annotations.NullMarked;

@AnalyzeClasses(packages = "yoneyama.dev.homepage", importOptions = ImportOption.DoNotIncludeTests.class)
class ArchitectureTest {

  @ArchTest
  static final ArchRule 生成コード以外のすべてのパッケージにNullMarkedが付いている = classes()
      .that().resideOutsideOfPackage("yoneyama.dev.homepage.jooq..")
      .should(beInNullMarkedPackage());

  @ArchTest
  static final ArchRule domainはほかのレイヤーとフレームワークに依存しない = noClasses()
      .that().resideInAPackage("yoneyama.dev.homepage.domain..")
      .should().dependOnClassesThat().resideInAnyPackage(
          "yoneyama.dev.homepage.application..",
          "yoneyama.dev.homepage.infrastructure..",
          "yoneyama.dev.homepage.presentation..",
          "yoneyama.dev.homepage.jooq..",
          "org.springframework..",
          "org.jooq..",
          "jakarta.validation..",
          "lombok..");

  @ArchTest
  static final ArchRule domainは現在時刻と乱数を読まない = noClasses()
      .that().resideInAPackage("yoneyama.dev.homepage.domain..")
      .should().callMethodWhere(target(name("now")).and(target(owner(resideInAPackage("java.time")))))
      .orShould().callMethod(System.class, "currentTimeMillis")
      .orShould().callMethod(System.class, "nanoTime")
      .orShould().callMethod(UUID.class, "randomUUID")
      .orShould().dependOnClassesThat().belongToAnyOf(Clock.class, Random.class, SecureRandom.class, ThreadLocalRandom.class);

  @ArchTest
  static final ArchRule jOOQの生成コードはinfrastructureだけが使う = noClasses()
      .that().resideOutsideOfPackages("yoneyama.dev.homepage.infrastructure..", "yoneyama.dev.homepage.jooq..")
      .should().dependOnClassesThat().resideInAPackage("yoneyama.dev.homepage.jooq..");

  private static ArchCondition<JavaClass> beInNullMarkedPackage() {
    return new ArchCondition<>("be in a @NullMarked package") {
      @Override
      public void check(JavaClass javaClass, ConditionEvents events) {
        boolean marked = javaClass.getPackage().isAnnotatedWith(NullMarked.class);
        events.add(new SimpleConditionEvent(javaClass, marked, javaClass.getPackageName() + " に @NullMarked が付いていない"));
      }
    };
  }
}

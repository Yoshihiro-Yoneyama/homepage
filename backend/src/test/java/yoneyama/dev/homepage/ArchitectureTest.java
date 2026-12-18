package yoneyama.dev.homepage;

import static com.tngtech.archunit.core.domain.JavaCall.Predicates.target;
import static com.tngtech.archunit.core.domain.JavaClass.Predicates.resideInAPackage;
import static com.tngtech.archunit.core.domain.properties.HasName.Predicates.name;
import static com.tngtech.archunit.core.domain.properties.HasOwner.Predicates.With.owner;
import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.classes;
import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.methods;
import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.noClasses;
import static com.tngtech.archunit.library.Architectures.layeredArchitecture;
import static com.tngtech.archunit.library.dependencies.SlicesRuleDefinition.slices;

import com.tngtech.archunit.core.domain.JavaClass;
import com.tngtech.archunit.core.domain.JavaMethod;
import com.tngtech.archunit.core.domain.JavaModifier;
import com.tngtech.archunit.core.importer.ImportOption;
import com.tngtech.archunit.junit.AnalyzeClasses;
import com.tngtech.archunit.junit.ArchTest;
import com.tngtech.archunit.lang.ArchCondition;
import com.tngtech.archunit.lang.ArchRule;
import com.tngtech.archunit.lang.ConditionEvents;
import com.tngtech.archunit.lang.SimpleConditionEvent;
import java.lang.reflect.AnnotatedElement;
import java.security.SecureRandom;
import java.time.Clock;
import java.util.Arrays;
import java.util.List;
import java.util.Optional;
import java.util.Random;
import java.util.UUID;
import java.util.concurrent.ThreadLocalRandom;
import java.util.function.Predicate;
import org.jspecify.annotations.NullMarked;
import org.springframework.core.annotation.AnnotatedElementUtils;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import yoneyama.dev.homepage.domain.post.PostRepository;

@AnalyzeClasses(
    packages = "yoneyama.dev.homepage",
    importOptions = ImportOption.DoNotIncludeTests.class)
class ArchitectureTest {

  private static final String ADMIN_API_PREFIX = "/api/admin/";

  @ArchTest
  static final ArchRule 生成コード以外のすべてのパッケージにNullMarkedが付いている =
      classes()
          .that()
          .resideOutsideOfPackage("yoneyama.dev.homepage.jooq..")
          .should(beInNullMarkedPackage());

  @ArchTest
  static final ArchRule domainはほかのレイヤーとフレームワークに依存しない =
      noClasses()
          .that()
          .resideInAPackage("yoneyama.dev.homepage.domain..")
          .should()
          .dependOnClassesThat()
          .resideInAnyPackage(
              "yoneyama.dev.homepage.application..",
              "yoneyama.dev.homepage.infrastructure..",
              "yoneyama.dev.homepage.presentation..",
              "yoneyama.dev.homepage.jooq..",
              "org.springframework..",
              "org.jooq..",
              "jakarta.validation..",
              "lombok..");

  @ArchTest
  static final ArchRule domainは現在時刻と乱数を読まない =
      noClasses()
          .that()
          .resideInAPackage("yoneyama.dev.homepage.domain..")
          .should()
          .callMethodWhere(target(name("now")).and(target(owner(resideInAPackage("java.time")))))
          .orShould()
          .callMethod(System.class, "currentTimeMillis")
          .orShould()
          .callMethod(System.class, "nanoTime")
          .orShould()
          .callMethod(UUID.class, "randomUUID")
          .orShould()
          .dependOnClassesThat()
          .belongToAnyOf(Clock.class, Random.class, SecureRandom.class, ThreadLocalRandom.class);

  @ArchTest
  static final ArchRule jOOQの生成コードはinfrastructureだけが使う =
      noClasses()
          .that()
          .resideOutsideOfPackages(
              "yoneyama.dev.homepage.infrastructure..", "yoneyama.dev.homepage.jooq..")
          .should()
          .dependOnClassesThat()
          .resideInAPackage("yoneyama.dev.homepage.jooq..");

  @ArchTest
  static final ArchRule 一番上のパッケージにはHomepageApplicationだけを置く =
      classes()
          .that()
          .resideInAPackage("yoneyama.dev.homepage")
          .and()
          .doNotHaveSimpleName("package-info")
          .should()
          .be(HomepageApplication.class);

  @ArchTest
  static final ArchRule レイヤーの依存は外側から内側に向かう =
      layeredArchitecture()
          .consideringOnlyDependenciesInLayers()
          .layer("presentation")
          .definedBy("yoneyama.dev.homepage.presentation..")
          .layer("application")
          .definedBy("yoneyama.dev.homepage.application..")
          .layer("domain")
          .definedBy("yoneyama.dev.homepage.domain..")
          .layer("infrastructure")
          .definedBy("yoneyama.dev.homepage.infrastructure..")
          .whereLayer("presentation")
          .mayNotBeAccessedByAnyLayer()
          .whereLayer("application")
          .mayOnlyBeAccessedByLayers("presentation", "infrastructure")
          .whereLayer("domain")
          .mayOnlyBeAccessedByLayers("application", "infrastructure")
          .whereLayer("infrastructure")
          .mayNotBeAccessedByAnyLayer();

  @ArchTest
  static final ArchRule 記事のqueryはリードモデルだけを読みリポジトリを使わない =
      noClasses()
          .that()
          .resideInAPackage("yoneyama.dev.homepage.application.post.query..")
          .should()
          .dependOnClassesThat()
          .belongToAnyOf(PostRepository.class);

  @ArchTest
  static final ArchRule ユースケースどうしは依存しない =
      slices()
          .matching("yoneyama.dev.homepage.application.(*).(*).(*)..")
          .should()
          .notDependOnEachOther();

  @ArchTest
  static final ArchRule ユースケースはcommandかqueryかprojectionの下のディレクトリに置く =
      classes()
          .that()
          .resideInAPackage("yoneyama.dev.homepage.application..")
          .and()
          .areAnnotatedWith(Service.class)
          .should()
          .resideInAnyPackage(
              "yoneyama.dev.homepage.application.*.command.*",
              "yoneyama.dev.homepage.application.*.query.*",
              "yoneyama.dev.homepage.application.*.projection.*");

  @ArchTest
  static final ArchRule ユースケースの公開メソッドはexecuteだけ =
      classes()
          .that()
          .resideInAPackage("yoneyama.dev.homepage.application..")
          .and()
          .areAnnotatedWith(Service.class)
          .should(haveOnlyExecuteAsPublicMethod());

  @ArchTest
  static final ArchRule 書き込むユースケースのexecuteはトランザクションの中で動く =
      methods()
          .that()
          .haveName("execute")
          .and()
          .areDeclaredInClassesThat()
          .resideInAnyPackage(
              "yoneyama.dev.homepage.application.*.command.*",
              "yoneyama.dev.homepage.application.*.projection.*")
          .and()
          .areDeclaredInClassesThat()
          .areAnnotatedWith(Service.class)
          .should()
          .beAnnotatedWith(Transactional.class);

  @ArchTest
  static final ArchRule 名前がAdminのコントローラーはapi_adminの下だけにAPIを置く =
      classes()
          .that()
          .areAnnotatedWith(RestController.class)
          .and()
          .haveSimpleNameStartingWith("Admin")
          .should(
              mapEveryPath("under " + ADMIN_API_PREFIX, path -> path.startsWith(ADMIN_API_PREFIX)));

  @ArchTest
  static final ArchRule 名前がPublicのコントローラーはapi_adminの下にAPIを置かない =
      classes()
          .that()
          .areAnnotatedWith(RestController.class)
          .and()
          .haveSimpleNameStartingWith("Public")
          .should(
              mapEveryPath(
                  "outside " + ADMIN_API_PREFIX, path -> !path.startsWith(ADMIN_API_PREFIX)));

  private static ArchCondition<JavaClass> mapEveryPath(
      String description, Predicate<String> allowed) {
    return new ArchCondition<>("map every path " + description) {
      @Override
      public void check(JavaClass javaClass, ConditionEvents events) {
        List<String> violations =
            requestPaths(javaClass.reflect()).stream().filter(allowed.negate()).toList();
        events.add(
            new SimpleConditionEvent(
                javaClass,
                violations.isEmpty(),
                javaClass.getSimpleName() + " のパスが規則に合わない: " + violations));
      }
    };
  }

  private static List<String> requestPaths(Class<?> controller) {
    List<String> prefixes =
        mergedRequestMapping(controller)
            .map(mapping -> pathsOf(mapping))
            .orElseGet(() -> List.of(""));
    return Arrays.stream(controller.getDeclaredMethods())
        .flatMap(method -> mergedRequestMapping(method).stream())
        .flatMap(mapping ->
            prefixes.stream()
                .flatMap(prefix -> pathsOf(mapping).stream().map(path -> prefix + path)))
        .toList();
  }

  private static Optional<RequestMapping> mergedRequestMapping(AnnotatedElement element) {
    return Optional.ofNullable(
        AnnotatedElementUtils.findMergedAnnotation(element, RequestMapping.class));
  }

  private static List<String> pathsOf(RequestMapping mapping) {
    return mapping.path().length == 0 ? List.of("") : List.of(mapping.path());
  }

  private static ArchCondition<JavaClass> haveOnlyExecuteAsPublicMethod() {
    return new ArchCondition<>("have only execute as public method") {
      @Override
      public void check(JavaClass javaClass, ConditionEvents events) {
        List<String> publicMethods =
            javaClass.getMethods().stream()
                .filter(method -> method.getModifiers().contains(JavaModifier.PUBLIC))
                .map(JavaMethod::getName)
                .toList();
        events.add(
            new SimpleConditionEvent(
                javaClass,
                publicMethods.equals(List.of("execute")),
                javaClass.getName() + " の公開メソッドが execute だけではない: " + publicMethods));
      }
    };
  }

  private static ArchCondition<JavaClass> beInNullMarkedPackage() {
    return new ArchCondition<>("be in a @NullMarked package") {
      @Override
      public void check(JavaClass javaClass, ConditionEvents events) {
        boolean marked = javaClass.getPackage().isAnnotatedWith(NullMarked.class);
        events.add(
            new SimpleConditionEvent(
                javaClass, marked, javaClass.getPackageName() + " に @NullMarked が付いていない"));
      }
    };
  }
}

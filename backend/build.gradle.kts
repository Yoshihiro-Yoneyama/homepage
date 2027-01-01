import net.ltgt.gradle.errorprone.CheckSeverity
import net.ltgt.gradle.errorprone.errorprone
import org.jooq.meta.jaxb.ForcedType
import org.jooq.meta.jaxb.Property

plugins {
  java
  id("org.springframework.boot") version "4.2.1"
  id("io.spring.dependency-management") version "1.1.7"
  id("com.diffplug.spotless") version "8.12.0"
  id("nu.studer.jooq") version "10.2.1"
  id("net.ltgt.errorprone") version "5.2.0"
}

group = "yoneyama.dev"
version = "0.0.1-SNAPSHOT"
description = "homepage"

java {
  toolchain {
    languageVersion = JavaLanguageVersion.of(25)
  }
}

repositories {
  mavenCentral()
}

dependencies {
  implementation("org.springframework.boot:spring-boot-starter-actuator")
  runtimeOnly("io.micrometer:micrometer-registry-prometheus")
  implementation("org.springframework.boot:spring-boot-starter-validation")
  implementation("org.springframework.boot:spring-boot-starter-webmvc")
  implementation("org.springframework.boot:spring-boot-starter-jooq")
  implementation("org.springframework.boot:spring-boot-starter-security")
  implementation("org.springframework.boot:spring-boot-starter-session-jdbc")
  implementation("org.jspecify:jspecify")
  implementation("org.springdoc:springdoc-openapi-starter-webmvc-api:3.3.1")
  runtimeOnly("org.postgresql:postgresql")
  compileOnly("org.projectlombok:lombok")
  annotationProcessor("org.projectlombok:lombok")
  jooqGenerator("org.jooq:jooq-meta-extensions:3.21.10")
  errorprone("com.google.errorprone:error_prone_core:2.54.0")
  errorprone("com.uber.nullaway:nullaway:0.14.4")

  testImplementation("org.springframework.boot:spring-boot-starter-actuator-test")
  testImplementation("org.springframework.boot:spring-boot-starter-validation-test")
  testImplementation("org.springframework.boot:spring-boot-starter-webmvc-test")
  testCompileOnly("org.projectlombok:lombok")
  // テスト時だけ本物の PostgreSQL をコンテナで立てる
  testImplementation("org.springframework.boot:spring-boot-testcontainers")
  testImplementation("org.testcontainers:testcontainers-postgresql")
  // テスト用の DB に migration/sql を適用する(本番は migrate コンテナが適用する)
  testImplementation("org.springframework.boot:spring-boot-starter-flyway")
  testRuntimeOnly("org.flywaydb:flyway-database-postgresql")
  testImplementation("com.tngtech.archunit:archunit-junit5:1.5.1")
  testImplementation("org.awaitility:awaitility")
  testRuntimeOnly("org.junit.platform:junit-platform-launcher")
  testAnnotationProcessor("org.projectlombok:lombok")
}

// テストで使う PostgreSQL のイメージを、docker-compose.yaml の db から読み取る。
// バージョンは compose の 1 か所だけで管理し、本番とテストを常にそろえる。
// 読み取りはテストを実行するときだけ行う(Docker のビルドの中には compose がないため)。
val composeFile = file("../docker-compose.yaml")
fun postgresImageFromCompose(): String =
  Regex("""^\s*image:\s*(postgres:\S+)\s*$""", RegexOption.MULTILINE)
    .find(composeFile.readText())?.groupValues?.get(1)
    ?: error("docker-compose.yaml に postgres の image が見つかりません")

tasks.withType<JavaCompile>().configureEach {
  options.errorprone {
    disableAllChecks = true
    check("NullAway", CheckSeverity.ERROR)
    option("NullAway:JSpecifyMode", "true")
    option("NullAway:OnlyNullMarked", "true")
    option("NullAway:CheckOptionalEmptiness", "true")
    option("NullAway:HandleTestAssertionLibraries", "true")
    excludedPaths = ".*/build/generated-src/.*"
  }
}

val openApiFile = file("../api/openapi.json")

tasks.withType<Test> {
  useJUnitPlatform()
  inputs.file(composeFile).withPropertyName("composeFile").withPathSensitivity(PathSensitivity.RELATIVE)
  inputs.files(fileTree("../migration/sql")).withPropertyName("migrations").withPathSensitivity(PathSensitivity.RELATIVE)
  jvmArgumentProviders.add(CommandLineArgumentProvider {
    listOf("-Dtest.postgres.image=${postgresImageFromCompose()}")
  })
  // テストの Flyway が読む SQL の場所。jOOQ の生成と同じ migration/sql を指す
  systemProperty("spring.flyway.locations", "filesystem:${file("../migration/sql").absolutePath}")
  // OpenAPI の仕様書。OpenApiSpecTests が、今の API から生成したものと比べる
  systemProperty("openapi.file", openApiFile.absolutePath)
  inputs.files(openApiFile).withPropertyName("openApiFile").withPathSensitivity(PathSensitivity.RELATIVE)
}

tasks.register<Test>("updateOpenApi") {
  description = "今の API から OpenAPI の仕様書（api/openapi.json）を書き出す"
  group = "documentation"
  testClassesDirs = sourceSets.test.get().output.classesDirs
  classpath = sourceSets.test.get().runtimeClasspath
  filter { includeTestsMatching("yoneyama.dev.homepage.presentation.openapi.OpenApiSpecTests") }
  systemProperty("openapi.update", "true")
  outputs.upToDateWhen { false }
}

jooq {
  version.set("3.21.10")
  configurations {
    create("main") {
      jooqConfiguration.apply {
        generator.apply {
          name = "org.jooq.codegen.JavaGenerator"
          database.apply {
            name = "org.jooq.meta.extensions.ddl.DDLDatabase"
            properties.addAll(listOf(
              Property().withKey("scripts").withValue("${file("../migration/sql").absolutePath}/*.sql"),
              Property().withKey("sort").withValue("semantic"),
              Property().withKey("unqualifiedSchema").withValue("none"),
              Property().withKey("defaultNameCase").withValue("lower")
            ))
            excludes = "spring_session|spring_session_attributes"
            forcedTypes.add(ForcedType().withName("JSONB").withIncludeTypes("JSON"))
          }
          target.apply {
            packageName = "yoneyama.dev.homepage.jooq"
          }
        }
      }
    }
  }
}

tasks.named<nu.studer.gradle.jooq.JooqGenerate>("generateJooq") {
  inputs.files(fileTree("../migration/sql"))
    .withPropertyName("migrations")
    .withPathSensitivity(PathSensitivity.RELATIVE)
  allInputsDeclared.set(true)
}

spotless {
  java {
    target("src/**/*.java")
    googleJavaFormat("2.0.0")
  }
}

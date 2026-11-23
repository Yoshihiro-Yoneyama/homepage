import org.jooq.meta.jaxb.Property

plugins {
  java
  id("org.springframework.boot") version "4.2.0"
  id("io.spring.dependency-management") version "1.1.7"
  id("nu.studer.jooq") version "10.2.1"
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
  implementation("org.springframework.boot:spring-boot-starter-validation")
  implementation("org.springframework.boot:spring-boot-starter-webmvc")
  implementation("org.springframework.boot:spring-boot-starter-jooq")
  runtimeOnly("org.postgresql:postgresql")
  compileOnly("org.projectlombok:lombok")
  annotationProcessor("org.projectlombok:lombok")
  jooqGenerator("org.jooq:jooq-meta-extensions:3.21.9")

  testImplementation("org.springframework.boot:spring-boot-starter-actuator-test")
  testImplementation("org.springframework.boot:spring-boot-starter-validation-test")
  testImplementation("org.springframework.boot:spring-boot-starter-webmvc-test")
  testCompileOnly("org.projectlombok:lombok")
  testRuntimeOnly("org.junit.platform:junit-platform-launcher")
  testAnnotationProcessor("org.projectlombok:lombok")
}

tasks.withType<Test> {
  useJUnitPlatform()
}

jooq {
  version.set("3.21.9")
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
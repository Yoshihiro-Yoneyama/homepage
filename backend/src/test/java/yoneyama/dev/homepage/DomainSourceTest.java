package yoneyama.dev.homepage;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;

class DomainSourceTest {

  private static final Path DOMAIN_SOURCES = Path.of("src/main/java/yoneyama/dev/homepage/domain");

  @Test
  void domainのソースはLombokを使わない() throws IOException {
    List<Path> sources = javaFilesUnder(DOMAIN_SOURCES);

    assertThat(sources).isNotEmpty();
    assertThat(sources).filteredOn(DomainSourceTest::mentionsLombok).isEmpty();
  }

  private static List<Path> javaFilesUnder(Path root) throws IOException {
    try (Stream<Path> files = Files.walk(root)) {
      return files.filter(file -> file.toString().endsWith(".java")).toList();
    }
  }

  private static boolean mentionsLombok(Path source) {
    try {
      return Files.readString(source).contains("lombok");
    } catch (IOException e) {
      throw new IllegalStateException(e);
    }
  }
}

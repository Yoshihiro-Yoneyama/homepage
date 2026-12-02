package yoneyama.dev.homepage;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import yoneyama.dev.homepage.domain.IdGenerator;
import yoneyama.dev.homepage.infrastructure.UuidV7IdGenerator;

@SpringBootTest
@Import(TestcontainersConfiguration.class)
class HomepageApplicationTests {

  @Autowired
  IdGenerator idGenerator;

  @Test
  void contextLoads() {
  }

  @Test
  void IdGeneratorとしてUUIDv7の実装が注入される() {
    assertThat(idGenerator).isInstanceOf(UuidV7IdGenerator.class);
  }
}

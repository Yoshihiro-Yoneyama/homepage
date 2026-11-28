package yoneyama.dev.homepage;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;

@SpringBootTest
@Import(TestcontainersConfiguration.class)
class HomepageApplicationTests {

  @Test
  void contextLoads() {
  }

}

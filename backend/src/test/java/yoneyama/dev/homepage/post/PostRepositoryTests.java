package yoneyama.dev.homepage.post;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.transaction.annotation.Transactional;
import yoneyama.dev.homepage.TestcontainersConfiguration;

@SpringBootTest
@Import(TestcontainersConfiguration.class)
@Transactional // テストごとにロールバックし、ほかのテストにデータを残さない
class PostRepositoryTests {

  @Autowired
  private PostRepository repository;

  @Test
  void createReturnsGeneratedValues() {
    PostResponse created = repository.create(new PostRequest("Test title", "Test body"));

    // id と created_at は DB が入れた値が返ってくる
    assertThat(created.id()).isNotNull();
    assertThat(created.createdAt()).isNotNull();
    assertThat(created.title()).isEqualTo("Test title");
  }

  @Test
  void findAllReturnsNewestFirst() {
    repository.create(new PostRequest("Older", "body"));
    repository.create(new PostRequest("Newer", "body"));

    assertThat(repository.findAll())
        .extracting(PostResponse::title)
        .containsExactly("Newer", "Older");
  }
}

package yoneyama.dev.homepage.infrastructure.command;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Instant;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import yoneyama.dev.homepage.TestcontainersConfiguration;
import yoneyama.dev.homepage.domain.Id;
import yoneyama.dev.homepage.domain.IdGenerator;
import yoneyama.dev.homepage.domain.post.Body;
import yoneyama.dev.homepage.domain.post.Post;
import yoneyama.dev.homepage.domain.post.PostEvent.PostDrafted;
import yoneyama.dev.homepage.domain.post.PostRepository;
import yoneyama.dev.homepage.domain.post.Slug;
import yoneyama.dev.homepage.domain.post.Tags;
import yoneyama.dev.homepage.domain.post.Title;

@SpringBootTest
@Import(TestcontainersConfiguration.class)
class EventStoreLockTests {

  private static final Instant NOW = Instant.parse("2026-12-02T00:00:00Z");

  @Autowired PostRepository repository;

  @Autowired IdGenerator idGenerator;

  @Autowired PlatformTransactionManager transactionManager;

  @Test
  void 追記は先に始めた追記がコミットされるまで待つ() throws Exception {
    TransactionTemplate transaction = new TransactionTemplate(transactionManager);
    CountDownLatch firstAppended = new CountDownLatch(1);
    CountDownLatch releaseFirst = new CountDownLatch(1);
    Id<Post> firstId = idGenerator.generate();
    Id<Post> secondId = idGenerator.generate();

    try (ExecutorService executor = Executors.newFixedThreadPool(2)) {
      Future<?> first =
          executor.submit(() ->
              transaction.executeWithoutResult(status -> {
                repository.append(firstId, 0, List.of(draft(firstId)));
                firstAppended.countDown();
                await(releaseFirst);
              }));
      assertThat(firstAppended.await(10, TimeUnit.SECONDS)).isTrue();

      Future<?> second =
          executor.submit(() ->
              transaction.executeWithoutResult(
                  status -> repository.append(secondId, 0, List.of(draft(secondId)))));

      assertThatThrownBy(() -> second.get(1, TimeUnit.SECONDS))
          .isInstanceOf(TimeoutException.class);
      releaseFirst.countDown();
      first.get(10, TimeUnit.SECONDS);
      second.get(10, TimeUnit.SECONDS);
    }

    assertThat(repository.findById(secondId)).isPresent();
  }

  private static PostDrafted draft(Id<Post> id) {
    return Post.draft(
        id,
        new Slug("lock-" + id.value()),
        new Title("ロックの確認"),
        new Body("# Lock"),
        new Tags(List.of()),
        NOW);
  }

  private static void await(CountDownLatch latch) {
    try {
      latch.await(10, TimeUnit.SECONDS);
    } catch (InterruptedException e) {
      Thread.currentThread().interrupt();
      throw new IllegalStateException(e);
    }
  }
}

package yoneyama.dev.homepage.infrastructure.projection;

import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.ThreadPoolExecutor;
import java.util.concurrent.TimeUnit;
import java.util.stream.Stream;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.DisposableBean;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.dao.DataAccessResourceFailureException;
import org.springframework.dao.RecoverableDataAccessException;
import org.springframework.dao.TransientDataAccessException;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.transaction.CannotCreateTransactionException;
import org.springframework.transaction.event.TransactionalEventListener;
import yoneyama.dev.homepage.application.post.projection.haltpostprojection.HaltPostProjection;
import yoneyama.dev.homepage.application.post.projection.haltpostprojection.HaltPostProjectionInput;
import yoneyama.dev.homepage.application.post.projection.markpostreadmodelbuilt.MarkPostReadModelBuilt;
import yoneyama.dev.homepage.application.post.projection.projectposts.ProjectPosts;
import yoneyama.dev.homepage.application.post.projection.resumepostprojection.ResumePostProjection;
import yoneyama.dev.homepage.infrastructure.command.PostEventsAppended;

@Slf4j
@RequiredArgsConstructor
public class PostProjectionRunner implements ApplicationRunner, DisposableBean {

  private final ProjectPosts projectPosts;
  private final HaltPostProjection haltPostProjection;
  private final ResumePostProjection resumePostProjection;
  private final MarkPostReadModelBuilt markPostReadModelBuilt;
  private final ExecutorService executor =
      new ThreadPoolExecutor(
          1,
          1,
          0,
          TimeUnit.MILLISECONDS,
          new ArrayBlockingQueue<>(1),
          Thread.ofPlatform().name("post-projection").factory(),
          new ThreadPoolExecutor.DiscardPolicy());

  @Override
  public void run(ApplicationArguments arguments) {
    if (resumePostProjection.execute().wasHalted()) {
      log.info("止まっていた記事のプロジェクションを再開します");
    }
    requestRun();
  }

  @TransactionalEventListener
  void onEventsAppended(PostEventsAppended event) {
    requestRun();
  }

  @Scheduled(fixedDelayString = "${homepage.projection.polling-interval}")
  void poll() {
    requestRun();
  }

  @Override
  public void destroy() {
    executor.shutdownNow();
  }

  private void requestRun() {
    executor.execute(this::runUntilCaughtUp);
  }

  private void runUntilCaughtUp() {
    try {
      Stream.generate(projectPosts::execute).filter(output -> !output.hasMore()).findFirst();
      if (markPostReadModelBuilt.execute().marked()) {
        log.info("記事のリードモデルを最後まで作り終えました");
      }
    } catch (RuntimeException e) {
      if (isTransient(e)) {
        log.warn("記事のプロジェクションを DB に接続できないため中断します。次の機会に再開します", e);
        return;
      }
      log.error("記事のプロジェクションでイベントを処理できなかったため、止めます", e);
      haltPostProjection.execute(new HaltPostProjectionInput(e.getClass().getName()));
    }
  }

  private static boolean isTransient(RuntimeException e) {
    return e instanceof TransientDataAccessException
        || e instanceof RecoverableDataAccessException
        || e instanceof DataAccessResourceFailureException
        || e instanceof CannotCreateTransactionException;
  }
}

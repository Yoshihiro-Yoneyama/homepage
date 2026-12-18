package yoneyama.dev.homepage.application.post.projection.projectposts;

import java.util.List;
import java.util.OptionalLong;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import yoneyama.dev.homepage.application.post.projection.PostEventStream;
import yoneyama.dev.homepage.application.post.projection.PostProjectionCheckpoint;
import yoneyama.dev.homepage.application.post.projection.PostReadModelWriter;
import yoneyama.dev.homepage.application.post.projection.StoredPostEvent;
import yoneyama.dev.homepage.domain.post.PostEvent.PostDeleted;
import yoneyama.dev.homepage.domain.post.PostEvent.PostDrafted;
import yoneyama.dev.homepage.domain.post.PostEvent.PostEdited;
import yoneyama.dev.homepage.domain.post.PostEvent.PostPublished;
import yoneyama.dev.homepage.domain.post.PostEvent.PostUnpublished;

@Service
@RequiredArgsConstructor
public class ProjectPosts {

  static final int BATCH_SIZE = 100;
  private static final ProjectPostsOutput NOTHING_PROJECTED = new ProjectPostsOutput(0, false);

  private final PostProjectionCheckpoint checkpoint;
  private final PostEventStream eventStream;
  private final PostReadModelWriter readModel;

  @Transactional
  public ProjectPostsOutput execute() {
    if (!hasEventsToProject()) {
      return NOTHING_PROJECTED;
    }
    OptionalLong position = checkpoint.lockIfRunnable();
    if (position.isEmpty()) {
      return NOTHING_PROJECTED;
    }
    List<StoredPostEvent> events = eventStream.readAfter(position.getAsLong(), BATCH_SIZE);
    events.forEach(this::project);
    if (!events.isEmpty()) {
      checkpoint.advanceTo(events.getLast().position());
    }
    return new ProjectPostsOutput(events.size(), events.size() == BATCH_SIZE);
  }

  private boolean hasEventsToProject() {
    OptionalLong position = checkpoint.readIfRunnable();
    return position.isPresent() && eventStream.hasEventsAfter(position.getAsLong());
  }

  private void project(StoredPostEvent stored) {
    int version = stored.version();
    switch (stored.event()) {
      case PostDrafted drafted ->
          readModel.addDraft(
              drafted.postId(),
              version,
              drafted.slug(),
              drafted.title(),
              drafted.body(),
              drafted.tags(),
              drafted.occurredAt());
      case PostEdited edited ->
          readModel.replaceContent(
              edited.postId(),
              version,
              edited.slug(),
              edited.title(),
              edited.body(),
              edited.tags(),
              edited.occurredAt());
      case PostPublished published ->
          readModel.markPublished(published.postId(), version, published.occurredAt());
      case PostUnpublished unpublished -> readModel.markUnpublished(unpublished.postId(), version);
      case PostDeleted deleted -> readModel.remove(deleted.postId(), version);
    }
  }
}

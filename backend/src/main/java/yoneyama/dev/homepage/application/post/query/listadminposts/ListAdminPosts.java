package yoneyama.dev.homepage.application.post.query.listadminposts;

import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import yoneyama.dev.homepage.application.post.query.AdminPostCursor;
import yoneyama.dev.homepage.application.post.query.AdminPostSummary;
import yoneyama.dev.homepage.application.post.query.CursorPage;
import yoneyama.dev.homepage.application.post.query.PostReadModelFreshness;
import yoneyama.dev.homepage.application.post.query.PostReadModels;
import yoneyama.dev.homepage.application.post.query.ReadModelStatus;

@Service
@RequiredArgsConstructor
public class ListAdminPosts {

  private final PostReadModels readModels;
  private final PostReadModelFreshness freshness;

  public ListAdminPostsOutput execute(ListAdminPostsInput input) {
    Optional<AdminPostCursor> after = input.cursor().map(AdminPostCursor::decode);
    ReadModelStatus status = freshness.awaitPosition(input.minPosition());
    CursorPage<AdminPostSummary> page =
        CursorPage.fetch(after, readModels::listAll, post -> AdminPostCursor.after(post).encode());
    return new ListAdminPostsOutput(page.items(), page.nextCursor(), status);
  }
}

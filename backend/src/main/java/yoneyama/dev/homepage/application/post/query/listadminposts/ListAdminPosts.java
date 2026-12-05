package yoneyama.dev.homepage.application.post.query.listadminposts;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import yoneyama.dev.homepage.application.post.query.AdminPostSummary;
import yoneyama.dev.homepage.application.post.query.Page;
import yoneyama.dev.homepage.application.post.query.PostReadModelFreshness;
import yoneyama.dev.homepage.application.post.query.PostReadModels;
import yoneyama.dev.homepage.application.post.query.ReadModelStatus;

@Service
@RequiredArgsConstructor
public class ListAdminPosts {

  private final PostReadModels readModels;
  private final PostReadModelFreshness freshness;

  public ListAdminPostsOutput execute(ListAdminPostsInput input) {
    ReadModelStatus status = freshness.awaitPosition(input.minPosition());
    Page<AdminPostSummary> page = Page.fetch(input.page(), readModels::listAll);
    return new ListAdminPostsOutput(page.items(), page.hasNext(), status);
  }
}

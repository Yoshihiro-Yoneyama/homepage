package yoneyama.dev.homepage.application.post.query.listpublishedposts;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import yoneyama.dev.homepage.application.post.query.Page;
import yoneyama.dev.homepage.application.post.query.PostReadModels;
import yoneyama.dev.homepage.application.post.query.PublishedPostSummary;
import yoneyama.dev.homepage.domain.post.Tag;

@Service
@RequiredArgsConstructor
public class ListPublishedPosts {

  private final PostReadModels readModels;

  @Transactional(readOnly = true)
  public ListPublishedPostsOutput execute(ListPublishedPostsInput input) {
    String tag = input.tag();
    Page<PublishedPostSummary> page = tag == null
        ? Page.fetch(input.page(), readModels::listPublished)
        : Page.fetch(input.page(), (offset, limit) -> readModels.listPublishedByTag(new Tag(tag), offset, limit));
    return new ListPublishedPostsOutput(page.items(), page.hasNext());
  }
}

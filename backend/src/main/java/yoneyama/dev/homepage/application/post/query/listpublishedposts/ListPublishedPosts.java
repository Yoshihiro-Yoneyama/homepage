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
    Page<PublishedPostSummary> page = input.tag()
        .map(Tag::new)
        .map(tag -> Page.fetch(input.page(), (offset, limit) -> readModels.listPublishedByTag(tag, offset, limit)))
        .orElseGet(() -> Page.fetch(input.page(), readModels::listPublished));
    return new ListPublishedPostsOutput(page.items(), page.hasNext());
  }
}

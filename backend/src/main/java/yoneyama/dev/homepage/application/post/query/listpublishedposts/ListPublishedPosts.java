package yoneyama.dev.homepage.application.post.query.listpublishedposts;

import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import yoneyama.dev.homepage.application.post.query.CursorPage;
import yoneyama.dev.homepage.application.post.query.PostReadModels;
import yoneyama.dev.homepage.application.post.query.PublishedPostCursor;
import yoneyama.dev.homepage.application.post.query.PublishedPostSummary;
import yoneyama.dev.homepage.domain.post.Tag;

@Service
@RequiredArgsConstructor
public class ListPublishedPosts {

  private final PostReadModels readModels;

  @Transactional(readOnly = true)
  public ListPublishedPostsOutput execute(ListPublishedPostsInput input) {
    Optional<PublishedPostCursor> after = input.cursor().map(PublishedPostCursor::decode);
    Optional<Tag> tag = input.tag().map(Tag::new);
    CursorPage<PublishedPostSummary> page =
        CursorPage.fetch(
            after,
            request ->
                tag.map(value -> readModels.listPublishedByTag(value, request))
                    .orElseGet(() -> readModels.listPublished(request)),
            post -> PublishedPostCursor.after(post).encode());
    return new ListPublishedPostsOutput(page.items(), page.nextCursor());
  }
}

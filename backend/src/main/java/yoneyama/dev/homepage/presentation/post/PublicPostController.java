package yoneyama.dev.homepage.presentation.post;

import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import yoneyama.dev.homepage.application.post.query.findpublishedpost.FindPublishedPost;
import yoneyama.dev.homepage.application.post.query.findpublishedpost.FindPublishedPostInput;
import yoneyama.dev.homepage.application.post.query.listpublishedposts.ListPublishedPosts;
import yoneyama.dev.homepage.application.post.query.listpublishedposts.ListPublishedPostsInput;
import yoneyama.dev.homepage.application.post.query.listpublishedposts.ListPublishedPostsOutput;
import yoneyama.dev.homepage.presentation.http.PublicCaching;

@RestController
@RequestMapping("/api/posts")
@RequiredArgsConstructor
public class PublicPostController {

  private final ListPublishedPosts listPublishedPosts;
  private final FindPublishedPost findPublishedPost;

  @GetMapping
  public ResponseEntity<PublishedPostListResponse> list(
      @RequestParam(required = false) @Nullable String cursor,
      @RequestParam(required = false) @Nullable String tag) {
    ListPublishedPostsOutput output =
        listPublishedPosts.execute(
            new ListPublishedPostsInput(Optional.ofNullable(cursor), Optional.ofNullable(tag)));
    return PublicCaching.ok(
        new PublishedPostListResponse(
            output.posts().stream().map(PublishedPostSummaryResponse::from).toList(),
            output.nextCursor().orElse(null)));
  }

  @GetMapping("/{slug}")
  public ResponseEntity<PublishedPostResponse> find(@PathVariable String slug) {
    return PublicCaching.ok(
        PublishedPostResponse.from(
            findPublishedPost.execute(new FindPublishedPostInput(slug)).post()));
  }
}

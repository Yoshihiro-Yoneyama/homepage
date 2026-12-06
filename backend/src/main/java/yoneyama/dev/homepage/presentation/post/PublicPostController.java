package yoneyama.dev.homepage.presentation.post;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import yoneyama.dev.homepage.application.post.query.Page;
import yoneyama.dev.homepage.application.post.query.findpublishedpost.FindPublishedPost;
import yoneyama.dev.homepage.application.post.query.findpublishedpost.FindPublishedPostInput;
import yoneyama.dev.homepage.application.post.query.listpublishedposts.ListPublishedPosts;
import yoneyama.dev.homepage.application.post.query.listpublishedposts.ListPublishedPostsInput;
import yoneyama.dev.homepage.application.post.query.listpublishedposts.ListPublishedPostsOutput;

@RestController
@RequestMapping("/api/posts")
@RequiredArgsConstructor
public class PublicPostController {

  private final ListPublishedPosts listPublishedPosts;
  private final FindPublishedPost findPublishedPost;

  @GetMapping
  public PublishedPostListResponse list(
      @RequestParam(defaultValue = "1") @Min(1) @Max(Page.MAX_NUMBER) int page,
      @RequestParam(required = false) @Nullable String tag) {
    ListPublishedPostsOutput output = listPublishedPosts.execute(new ListPublishedPostsInput(page, Optional.ofNullable(tag)));
    return new PublishedPostListResponse(output.posts().stream().map(PublishedPostSummaryResponse::from).toList(), output.hasNext());
  }

  @GetMapping("/{slug}")
  public PublishedPostResponse find(@PathVariable String slug) {
    return PublishedPostResponse.from(findPublishedPost.execute(new FindPublishedPostInput(slug)).post());
  }
}

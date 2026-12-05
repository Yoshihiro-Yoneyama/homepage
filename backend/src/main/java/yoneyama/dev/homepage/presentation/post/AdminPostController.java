package yoneyama.dev.homepage.presentation.post;

import static java.util.Objects.requireNonNull;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import java.net.URI;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import yoneyama.dev.homepage.application.post.command.deletepost.DeletePost;
import yoneyama.dev.homepage.application.post.command.deletepost.DeletePostInput;
import yoneyama.dev.homepage.application.post.command.deletepost.DeletePostOutput;
import yoneyama.dev.homepage.application.post.command.draftpost.DraftPost;
import yoneyama.dev.homepage.application.post.command.draftpost.DraftPostInput;
import yoneyama.dev.homepage.application.post.command.draftpost.DraftPostOutput;
import yoneyama.dev.homepage.application.post.command.editpost.EditPost;
import yoneyama.dev.homepage.application.post.command.editpost.EditPostInput;
import yoneyama.dev.homepage.application.post.command.editpost.EditPostOutput;
import yoneyama.dev.homepage.application.post.command.publishpost.PublishPost;
import yoneyama.dev.homepage.application.post.command.publishpost.PublishPostInput;
import yoneyama.dev.homepage.application.post.command.publishpost.PublishPostOutput;
import yoneyama.dev.homepage.application.post.command.unpublishpost.UnpublishPost;
import yoneyama.dev.homepage.application.post.command.unpublishpost.UnpublishPostInput;
import yoneyama.dev.homepage.application.post.command.unpublishpost.UnpublishPostOutput;
import yoneyama.dev.homepage.application.post.query.Page;
import yoneyama.dev.homepage.application.post.query.findadminpost.FindAdminPost;
import yoneyama.dev.homepage.application.post.query.findadminpost.FindAdminPostInput;
import yoneyama.dev.homepage.application.post.query.findadminpost.FindAdminPostOutput;
import yoneyama.dev.homepage.application.post.query.listadminposts.ListAdminPosts;
import yoneyama.dev.homepage.application.post.query.listadminposts.ListAdminPostsInput;
import yoneyama.dev.homepage.application.post.query.listadminposts.ListAdminPostsOutput;

@RestController
@RequestMapping("/api/admin/posts")
@RequiredArgsConstructor
public class AdminPostController {

  private final DraftPost draftPost;
  private final EditPost editPost;
  private final PublishPost publishPost;
  private final UnpublishPost unpublishPost;
  private final DeletePost deletePost;
  private final ListAdminPosts listAdminPosts;
  private final FindAdminPost findAdminPost;

  @GetMapping
  public AdminPostListResponse list(
      @RequestParam(defaultValue = "1") @Min(1) @Max(Page.MAX_NUMBER) int page,
      @RequestParam(defaultValue = "0") @Min(0) long minPosition) {
    ListAdminPostsOutput output = listAdminPosts.execute(new ListAdminPostsInput(page, minPosition));
    return new AdminPostListResponse(output.posts().stream().map(AdminPostSummaryResponse::from).toList(), output.hasNext(),
        ReadModelResponse.from(output.readModelStatus()));
  }

  @GetMapping("/{id}")
  public AdminPostDetailResponse find(@PathVariable String id, @RequestParam(defaultValue = "0") @Min(0) long minPosition) {
    FindAdminPostOutput output = findAdminPost.execute(new FindAdminPostInput(id, minPosition));
    return new AdminPostDetailResponse(AdminPostResponse.from(output.post()), ReadModelResponse.from(output.readModelStatus()));
  }

  @PostMapping
  public ResponseEntity<PostCommandResponse> draft(@Valid @RequestBody DraftPostRequest request) {
    DraftPostOutput output = draftPost.execute(new DraftPostInput(
        requireNonNull(request.slug()), requireNonNull(request.title()), requireNonNull(request.body()), requireNonNull(request.tags())));
    return ResponseEntity.created(URI.create("/api/admin/posts/" + output.postId()))
        .body(new PostCommandResponse(output.postId(), output.version(), output.position()));
  }

  @PutMapping("/{id}")
  public PostCommandResponse edit(@PathVariable String id, @Valid @RequestBody EditPostRequest request) {
    EditPostOutput output = editPost.execute(new EditPostInput(id, requireNonNull(request.version()),
        requireNonNull(request.slug()), requireNonNull(request.title()), requireNonNull(request.body()), requireNonNull(request.tags())));
    return new PostCommandResponse(output.postId(), output.version(), output.position());
  }

  @PostMapping("/{id}/publish")
  public PostCommandResponse publish(@PathVariable String id, @Valid @RequestBody VersionRequest request) {
    PublishPostOutput output = publishPost.execute(new PublishPostInput(id, requireNonNull(request.version())));
    return new PostCommandResponse(output.postId(), output.version(), output.position());
  }

  @PostMapping("/{id}/unpublish")
  public PostCommandResponse unpublish(@PathVariable String id, @Valid @RequestBody VersionRequest request) {
    UnpublishPostOutput output = unpublishPost.execute(new UnpublishPostInput(id, requireNonNull(request.version())));
    return new PostCommandResponse(output.postId(), output.version(), output.position());
  }

  @DeleteMapping("/{id}")
  public PostCommandResponse delete(@PathVariable String id, @RequestParam int version) {
    DeletePostOutput output = deletePost.execute(new DeletePostInput(id, version));
    return new PostCommandResponse(output.postId(), output.version(), output.position());
  }
}

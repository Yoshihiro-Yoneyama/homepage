package yoneyama.dev.homepage.presentation.post;

import static java.util.Objects.requireNonNull;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import java.net.URI;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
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
import yoneyama.dev.homepage.application.post.query.findadminpost.FindAdminPost;
import yoneyama.dev.homepage.application.post.query.findadminpost.FindAdminPostInput;
import yoneyama.dev.homepage.application.post.query.findadminpost.FindAdminPostOutput;
import yoneyama.dev.homepage.application.post.query.listadminposts.ListAdminPosts;
import yoneyama.dev.homepage.application.post.query.listadminposts.ListAdminPostsInput;
import yoneyama.dev.homepage.application.post.query.listadminposts.ListAdminPostsOutput;
import yoneyama.dev.homepage.presentation.http.EntityTags;
import yoneyama.dev.homepage.presentation.http.ReturnsEntityTag;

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
      @RequestParam(required = false) @Nullable String cursor,
      @RequestParam(defaultValue = "0") @Min(0) long minPosition) {
    ListAdminPostsOutput output =
        listAdminPosts.execute(new ListAdminPostsInput(Optional.ofNullable(cursor), minPosition));
    return new AdminPostListResponse(
        output.posts().stream().map(AdminPostSummaryResponse::from).toList(),
        output.nextCursor().orElse(null),
        ReadModelResponse.from(output.readModelStatus()));
  }

  @GetMapping("/{id}")
  @ReturnsEntityTag
  public ResponseEntity<AdminPostDetailResponse> find(
      @PathVariable String id, @RequestParam(defaultValue = "0") @Min(0) long minPosition) {
    FindAdminPostOutput output = findAdminPost.execute(new FindAdminPostInput(id, minPosition));
    return ResponseEntity.ok()
        .eTag(EntityTags.of(output.post().version()))
        .body(
            new AdminPostDetailResponse(
                AdminPostResponse.from(output.post()),
                ReadModelResponse.from(output.readModelStatus())));
  }

  @ResponseStatus(HttpStatus.CREATED)
  @PostMapping
  @ReturnsEntityTag
  public ResponseEntity<PostCommandResponse> draft(@Valid @RequestBody DraftPostRequest request) {
    DraftPostOutput output =
        draftPost.execute(
            new DraftPostInput(
                requireNonNull(request.slug()),
                requireNonNull(request.title()),
                requireNonNull(request.body()),
                requireNonNull(request.tags())));
    return ResponseEntity.created(URI.create("/api/admin/posts/" + output.postId()))
        .eTag(EntityTags.of(output.version()))
        .body(new PostCommandResponse(output.postId(), output.version(), output.position()));
  }

  @PutMapping("/{id}")
  @ReturnsEntityTag
  public ResponseEntity<PostCommandResponse> edit(
      @PathVariable String id,
      @RequestHeader(name = HttpHeaders.IF_MATCH, required = false) @Nullable String ifMatch,
      @Valid @RequestBody EditPostRequest request) {
    EditPostOutput output =
        editPost.execute(
            new EditPostInput(
                id,
                EntityTags.requireVersion(ifMatch),
                requireNonNull(request.slug()),
                requireNonNull(request.title()),
                requireNonNull(request.body()),
                requireNonNull(request.tags())));
    return commandResponse(output.postId(), output.version(), output.position());
  }

  @PostMapping("/{id}/publish")
  @ReturnsEntityTag
  public ResponseEntity<PostCommandResponse> publish(
      @PathVariable String id,
      @RequestHeader(name = HttpHeaders.IF_MATCH, required = false) @Nullable String ifMatch) {
    PublishPostOutput output =
        publishPost.execute(new PublishPostInput(id, EntityTags.requireVersion(ifMatch)));
    return commandResponse(output.postId(), output.version(), output.position());
  }

  @PostMapping("/{id}/unpublish")
  @ReturnsEntityTag
  public ResponseEntity<PostCommandResponse> unpublish(
      @PathVariable String id,
      @RequestHeader(name = HttpHeaders.IF_MATCH, required = false) @Nullable String ifMatch) {
    UnpublishPostOutput output =
        unpublishPost.execute(new UnpublishPostInput(id, EntityTags.requireVersion(ifMatch)));
    return commandResponse(output.postId(), output.version(), output.position());
  }

  @DeleteMapping("/{id}")
  @ReturnsEntityTag
  public ResponseEntity<PostCommandResponse> delete(
      @PathVariable String id,
      @RequestHeader(name = HttpHeaders.IF_MATCH, required = false) @Nullable String ifMatch) {
    DeletePostOutput output =
        deletePost.execute(new DeletePostInput(id, EntityTags.requireVersion(ifMatch)));
    return commandResponse(output.postId(), output.version(), output.position());
  }

  private static ResponseEntity<PostCommandResponse> commandResponse(
      String postId, int version, long position) {
    return ResponseEntity.ok()
        .eTag(EntityTags.of(version))
        .body(new PostCommandResponse(postId, version, position));
  }
}

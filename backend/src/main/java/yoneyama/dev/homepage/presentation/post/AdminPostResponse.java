package yoneyama.dev.homepage.presentation.post;

import java.time.Instant;
import java.util.List;
import org.jspecify.annotations.Nullable;
import yoneyama.dev.homepage.application.post.query.AdminPost;

public record AdminPostResponse(
    String id,
    int version,
    PostStatusResponse status,
    String slug,
    String title,
    String body,
    List<String> tags,
    Instant createdAt,
    Instant updatedAt,
    @Nullable Instant firstPublishedAt) {

  static AdminPostResponse from(AdminPost post) {
    return new AdminPostResponse(
        post.id(),
        post.version(),
        PostStatusResponse.valueOf(post.status()),
        post.slug(),
        post.title(),
        post.body(),
        post.tags(),
        post.createdAt(),
        post.updatedAt(),
        post.firstPublishedAt().orElse(null));
  }
}

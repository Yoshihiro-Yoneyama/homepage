package yoneyama.dev.homepage.presentation.post;

import java.time.Instant;
import java.util.List;
import org.jspecify.annotations.Nullable;
import yoneyama.dev.homepage.application.post.query.AdminPostSummary;

public record AdminPostSummaryResponse(
    String id,
    int version,
    PostStatusResponse status,
    String slug,
    String title,
    List<String> tags,
    Instant createdAt,
    Instant updatedAt,
    @Nullable Instant firstPublishedAt) {

  static AdminPostSummaryResponse from(AdminPostSummary post) {
    return new AdminPostSummaryResponse(
        post.id(),
        post.version(),
        PostStatusResponse.valueOf(post.status()),
        post.slug(),
        post.title(),
        post.tags(),
        post.createdAt(),
        post.updatedAt(),
        post.firstPublishedAt().orElse(null));
  }
}

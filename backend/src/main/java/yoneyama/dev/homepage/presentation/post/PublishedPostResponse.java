package yoneyama.dev.homepage.presentation.post;

import java.time.Instant;
import java.util.List;
import yoneyama.dev.homepage.application.post.query.PublishedPost;

public record PublishedPostResponse(
    String slug,
    String title,
    String body,
    List<String> tags,
    Instant firstPublishedAt,
    Instant updatedAt) {

  static PublishedPostResponse from(PublishedPost post) {
    return new PublishedPostResponse(
        post.slug(),
        post.title(),
        post.body(),
        post.tags(),
        post.firstPublishedAt(),
        post.updatedAt());
  }
}

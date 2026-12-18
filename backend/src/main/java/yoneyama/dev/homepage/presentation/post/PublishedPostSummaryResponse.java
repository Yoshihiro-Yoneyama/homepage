package yoneyama.dev.homepage.presentation.post;

import java.time.Instant;
import java.util.List;
import yoneyama.dev.homepage.application.post.query.PublishedPostSummary;

public record PublishedPostSummaryResponse(
    String slug, String title, List<String> tags, Instant firstPublishedAt, Instant updatedAt) {

  static PublishedPostSummaryResponse from(PublishedPostSummary post) {
    return new PublishedPostSummaryResponse(
        post.slug(), post.title(), post.tags(), post.firstPublishedAt(), post.updatedAt());
  }
}

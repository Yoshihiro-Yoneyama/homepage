package yoneyama.dev.homepage.application.post.query;

import java.time.Instant;
import java.util.List;
import java.util.Objects;

public record PublishedPostSummary(
    String slug, String title, List<String> tags, Instant firstPublishedAt, Instant updatedAt) {

  public PublishedPostSummary {
    Objects.requireNonNull(slug, "slug");
    Objects.requireNonNull(title, "title");
    tags = List.copyOf(Objects.requireNonNull(tags, "tags"));
    Objects.requireNonNull(firstPublishedAt, "firstPublishedAt");
    Objects.requireNonNull(updatedAt, "updatedAt");
  }
}

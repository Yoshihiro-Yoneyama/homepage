package yoneyama.dev.homepage.application.post.query;

import java.time.Instant;
import java.util.List;
import java.util.Objects;

public record PublishedPost(
    String slug,
    String title,
    String body,
    List<String> tags,
    Instant firstPublishedAt,
    Instant updatedAt) {

  public PublishedPost {
    Objects.requireNonNull(slug, "slug");
    Objects.requireNonNull(title, "title");
    Objects.requireNonNull(body, "body");
    tags = List.copyOf(Objects.requireNonNull(tags, "tags"));
    Objects.requireNonNull(firstPublishedAt, "firstPublishedAt");
    Objects.requireNonNull(updatedAt, "updatedAt");
  }
}

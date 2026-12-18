package yoneyama.dev.homepage.application.post.query;

import java.time.Instant;
import java.util.List;
import java.util.Objects;
import java.util.Optional;

public record AdminPost(
    String id,
    int version,
    String status,
    String slug,
    String title,
    String body,
    List<String> tags,
    Instant createdAt,
    Instant updatedAt,
    Optional<Instant> firstPublishedAt) {

  public AdminPost {
    Objects.requireNonNull(id, "id");
    Objects.requireNonNull(status, "status");
    Objects.requireNonNull(slug, "slug");
    Objects.requireNonNull(title, "title");
    Objects.requireNonNull(body, "body");
    tags = List.copyOf(Objects.requireNonNull(tags, "tags"));
    Objects.requireNonNull(createdAt, "createdAt");
    Objects.requireNonNull(updatedAt, "updatedAt");
    Objects.requireNonNull(firstPublishedAt, "firstPublishedAt");
  }
}

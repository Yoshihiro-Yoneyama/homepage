package yoneyama.dev.homepage.application.post.query;

import java.time.Instant;
import java.util.List;
import java.util.Objects;

public record Book(
    String slug, String title, List<String> tags, Instant firstPublishedAt, int length) {

  public Book {
    Objects.requireNonNull(slug, "slug");
    Objects.requireNonNull(title, "title");
    tags = List.copyOf(Objects.requireNonNull(tags, "tags"));
    Objects.requireNonNull(firstPublishedAt, "firstPublishedAt");
  }
}

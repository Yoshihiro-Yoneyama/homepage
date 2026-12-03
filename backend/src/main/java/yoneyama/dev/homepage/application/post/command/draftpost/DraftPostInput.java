package yoneyama.dev.homepage.application.post.command.draftpost;

import java.util.List;
import java.util.Objects;

public record DraftPostInput(String slug, String title, String body, List<String> tags) {

  public DraftPostInput {
    Objects.requireNonNull(slug, "slug");
    Objects.requireNonNull(title, "title");
    Objects.requireNonNull(body, "body");
    tags = List.copyOf(Objects.requireNonNull(tags, "tags"));
  }
}

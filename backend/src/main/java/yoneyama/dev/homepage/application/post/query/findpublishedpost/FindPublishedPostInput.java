package yoneyama.dev.homepage.application.post.query.findpublishedpost;

import java.util.Objects;

public record FindPublishedPostInput(String slug) {

  public FindPublishedPostInput {
    Objects.requireNonNull(slug, "slug");
  }
}

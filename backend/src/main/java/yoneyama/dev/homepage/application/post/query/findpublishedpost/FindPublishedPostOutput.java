package yoneyama.dev.homepage.application.post.query.findpublishedpost;

import java.util.Objects;
import yoneyama.dev.homepage.application.post.query.PublishedPost;

public record FindPublishedPostOutput(PublishedPost post) {

  public FindPublishedPostOutput {
    Objects.requireNonNull(post, "post");
  }
}

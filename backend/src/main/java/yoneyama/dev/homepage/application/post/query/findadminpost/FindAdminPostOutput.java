package yoneyama.dev.homepage.application.post.query.findadminpost;

import java.util.Objects;
import yoneyama.dev.homepage.application.post.query.AdminPost;
import yoneyama.dev.homepage.application.post.query.ReadModelStatus;

public record FindAdminPostOutput(AdminPost post, ReadModelStatus readModelStatus) {

  public FindAdminPostOutput {
    Objects.requireNonNull(post, "post");
    Objects.requireNonNull(readModelStatus, "readModelStatus");
  }
}

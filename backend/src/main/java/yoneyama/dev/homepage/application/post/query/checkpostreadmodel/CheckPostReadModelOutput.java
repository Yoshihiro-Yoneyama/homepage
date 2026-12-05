package yoneyama.dev.homepage.application.post.query.checkpostreadmodel;

import java.util.Objects;
import yoneyama.dev.homepage.application.post.query.ReadModelStatus;

public record CheckPostReadModelOutput(ReadModelStatus status) {

  public CheckPostReadModelOutput {
    Objects.requireNonNull(status, "status");
  }
}

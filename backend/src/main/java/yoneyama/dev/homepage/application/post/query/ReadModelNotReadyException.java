package yoneyama.dev.homepage.application.post.query;

import java.util.Objects;

public class ReadModelNotReadyException extends RuntimeException {

  private final ReadModelStatus status;

  public ReadModelNotReadyException(ReadModelStatus status) {
    super("リードモデルがまだ追いついていません: " + status);
    if (Objects.requireNonNull(status, "status") == ReadModelStatus.CAUGHT_UP) {
      throw new IllegalArgumentException("追いついているときには使いません");
    }
    this.status = status;
  }

  public ReadModelStatus status() {
    return status;
  }
}

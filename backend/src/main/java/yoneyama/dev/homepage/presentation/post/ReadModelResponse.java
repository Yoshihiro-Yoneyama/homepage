package yoneyama.dev.homepage.presentation.post;

import yoneyama.dev.homepage.application.post.query.ReadModelStatus;

public record ReadModelResponse(ReadModelStatus status) {

  static ReadModelResponse from(ReadModelStatus status) {
    return new ReadModelResponse(status);
  }
}

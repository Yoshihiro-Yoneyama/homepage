package yoneyama.dev.homepage.presentation.publisher;

import yoneyama.dev.homepage.application.publisher.query.findpublisher.FindPublisherOutput;

public record AdminPublisherResponse(int version, PublisherResponse publisher) {

  static AdminPublisherResponse from(FindPublisherOutput publisher) {
    return new AdminPublisherResponse(publisher.version(), PublisherResponse.from(publisher));
  }
}

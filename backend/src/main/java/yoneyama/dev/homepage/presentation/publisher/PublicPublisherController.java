package yoneyama.dev.homepage.presentation.publisher;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import yoneyama.dev.homepage.application.publisher.query.findpublisher.FindPublisher;
import yoneyama.dev.homepage.presentation.http.PublicCaching;

@RestController
@RequiredArgsConstructor
public class PublicPublisherController {

  private final FindPublisher findPublisher;

  @GetMapping("/api/publisher")
  public ResponseEntity<PublisherResponse> findPublisher() {
    return PublicCaching.ok(PublisherResponse.from(findPublisher.execute()));
  }
}

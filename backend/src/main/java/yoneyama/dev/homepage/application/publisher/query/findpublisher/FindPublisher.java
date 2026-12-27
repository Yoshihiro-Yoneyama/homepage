package yoneyama.dev.homepage.application.publisher.query.findpublisher;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import yoneyama.dev.homepage.application.publisher.PublisherNotFoundException;
import yoneyama.dev.homepage.domain.publisher.PostalAddress;
import yoneyama.dev.homepage.domain.publisher.Publisher;
import yoneyama.dev.homepage.domain.publisher.PublisherDetails;
import yoneyama.dev.homepage.domain.publisher.PublisherRepository;
import yoneyama.dev.homepage.domain.publisher.VatNumber;

@Service
@RequiredArgsConstructor
public class FindPublisher {

  private final PublisherRepository repository;

  @Transactional(readOnly = true)
  public FindPublisherOutput execute() {
    return repository
        .find()
        .map(FindPublisher::toOutput)
        .orElseThrow(PublisherNotFoundException::new);
  }

  private static FindPublisherOutput toOutput(Publisher publisher) {
    PublisherDetails details = publisher.details();
    return new FindPublisherOutput(
        publisher.version(),
        details.name().value(),
        details.address().map(PostalAddress::value),
        details.phone().value(),
        details.email().value(),
        details.siren().value(),
        details.vatNumber().map(VatNumber::value),
        publisher.updatedAt());
  }
}

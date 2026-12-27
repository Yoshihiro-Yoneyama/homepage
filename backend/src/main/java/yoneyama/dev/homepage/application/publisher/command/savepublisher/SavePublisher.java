package yoneyama.dev.homepage.application.publisher.command.savepublisher;

import java.time.Clock;
import java.time.Instant;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import yoneyama.dev.homepage.domain.VersionConflictException;
import yoneyama.dev.homepage.domain.publisher.EmailAddress;
import yoneyama.dev.homepage.domain.publisher.LegalName;
import yoneyama.dev.homepage.domain.publisher.PhoneNumber;
import yoneyama.dev.homepage.domain.publisher.PostalAddress;
import yoneyama.dev.homepage.domain.publisher.Publisher;
import yoneyama.dev.homepage.domain.publisher.PublisherDetails;
import yoneyama.dev.homepage.domain.publisher.PublisherRepository;
import yoneyama.dev.homepage.domain.publisher.Siren;
import yoneyama.dev.homepage.domain.publisher.VatNumber;

@Service
@RequiredArgsConstructor
public class SavePublisher {

  private static final String AGGREGATE_NAME = "Publisher";

  private final PublisherRepository repository;
  private final Clock clock;

  @Transactional
  public SavePublisherOutput execute(SavePublisherInput input) {
    PublisherDetails details =
        new PublisherDetails(
            new LegalName(input.name()),
            input.address().map(PostalAddress::new),
            new PhoneNumber(input.phone()),
            new EmailAddress(input.email()),
            new Siren(input.siren()),
            input.vatNumber().map(VatNumber::new));
    Instant now = clock.instant();

    Optional<Publisher> current = repository.find();
    int currentVersion = current.map(Publisher::version).orElse(0);
    if (input.expectedVersion() != currentVersion) {
      throw new VersionConflictException(AGGREGATE_NAME, input.expectedVersion(), currentVersion);
    }
    Publisher saved =
        current
            .map(publisher -> publisher.revise(details, now))
            .orElseGet(() -> Publisher.register(details, now));
    repository.save(saved, currentVersion);
    return new SavePublisherOutput(saved.version());
  }
}

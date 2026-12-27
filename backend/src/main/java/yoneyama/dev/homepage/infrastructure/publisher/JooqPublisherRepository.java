package yoneyama.dev.homepage.infrastructure.publisher;

import static yoneyama.dev.homepage.jooq.homepage_publisher.Tables.PUBLISHER;

import java.time.ZoneOffset;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.jooq.DSLContext;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Propagation;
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

@Repository
@RequiredArgsConstructor
public class JooqPublisherRepository implements PublisherRepository {

  private static final short SINGLETON_ID = 1;
  private static final String AGGREGATE_NAME = "Publisher";

  private final DSLContext dsl;

  @Override
  public Optional<Publisher> find() {
    return dsl.selectFrom(PUBLISHER)
        .where(PUBLISHER.ID.eq(SINGLETON_ID))
        .fetchOptional(row ->
            new Publisher(
                row.getVersion(),
                new PublisherDetails(
                    new LegalName(row.getName()),
                    Optional.ofNullable(row.getAddress()).map(PostalAddress::new),
                    new PhoneNumber(row.getPhone()),
                    new EmailAddress(row.getEmail()),
                    new Siren(row.getSiren()),
                    Optional.ofNullable(row.getVatNumber()).map(VatNumber::new)),
                row.getUpdatedAt().toInstant()));
  }

  @Override
  @Transactional(propagation = Propagation.MANDATORY)
  public void save(Publisher publisher, int expectedVersion) {
    int written = expectedVersion == 0 ? insert(publisher) : update(publisher, expectedVersion);
    if (written != 1) {
      throw new VersionConflictException(AGGREGATE_NAME, expectedVersion, currentVersion());
    }
  }

  private int insert(Publisher publisher) {
    PublisherDetails details = publisher.details();
    return dsl.insertInto(PUBLISHER)
        .set(PUBLISHER.ID, SINGLETON_ID)
        .set(PUBLISHER.VERSION, publisher.version())
        .set(PUBLISHER.NAME, details.name().value())
        .set(PUBLISHER.ADDRESS, details.address().map(PostalAddress::value).orElse(null))
        .set(PUBLISHER.PHONE, details.phone().value())
        .set(PUBLISHER.EMAIL, details.email().value())
        .set(PUBLISHER.SIREN, details.siren().value())
        .set(PUBLISHER.VAT_NUMBER, details.vatNumber().map(VatNumber::value).orElse(null))
        .set(PUBLISHER.UPDATED_AT, publisher.updatedAt().atOffset(ZoneOffset.UTC))
        .onConflictDoNothing()
        .execute();
  }

  private int update(Publisher publisher, int expectedVersion) {
    PublisherDetails details = publisher.details();
    return dsl.update(PUBLISHER)
        .set(PUBLISHER.VERSION, publisher.version())
        .set(PUBLISHER.NAME, details.name().value())
        .set(PUBLISHER.ADDRESS, details.address().map(PostalAddress::value).orElse(null))
        .set(PUBLISHER.PHONE, details.phone().value())
        .set(PUBLISHER.EMAIL, details.email().value())
        .set(PUBLISHER.SIREN, details.siren().value())
        .set(PUBLISHER.VAT_NUMBER, details.vatNumber().map(VatNumber::value).orElse(null))
        .set(PUBLISHER.UPDATED_AT, publisher.updatedAt().atOffset(ZoneOffset.UTC))
        .where(PUBLISHER.ID.eq(SINGLETON_ID).and(PUBLISHER.VERSION.eq(expectedVersion)))
        .execute();
  }

  private int currentVersion() {
    return dsl.select(PUBLISHER.VERSION)
        .from(PUBLISHER)
        .where(PUBLISHER.ID.eq(SINGLETON_ID))
        .fetchOptional(PUBLISHER.VERSION)
        .orElse(0);
  }
}

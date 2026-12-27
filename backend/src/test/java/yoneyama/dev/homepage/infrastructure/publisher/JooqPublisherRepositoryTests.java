package yoneyama.dev.homepage.infrastructure.publisher;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Instant;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.transaction.annotation.Transactional;
import yoneyama.dev.homepage.TestcontainersConfiguration;
import yoneyama.dev.homepage.domain.VersionConflictException;
import yoneyama.dev.homepage.domain.publisher.EmailAddress;
import yoneyama.dev.homepage.domain.publisher.LegalName;
import yoneyama.dev.homepage.domain.publisher.PhoneNumber;
import yoneyama.dev.homepage.domain.publisher.PostalAddress;
import yoneyama.dev.homepage.domain.publisher.Publisher;
import yoneyama.dev.homepage.domain.publisher.PublisherDetails;
import yoneyama.dev.homepage.domain.publisher.PublisherRepository;
import yoneyama.dev.homepage.domain.publisher.Siren;

@SpringBootTest
@Import(TestcontainersConfiguration.class)
@Transactional
class JooqPublisherRepositoryTests {

  private static final Instant NOW = Instant.parse("2026-12-26T00:00:00Z");

  @Autowired PublisherRepository repository;

  @Test
  void 同時に初めて登録しても2つ目は競合にして1件だけにする() {
    repository.save(Publisher.register(details("先に登録"), NOW), 0);

    assertThatThrownBy(() -> repository.save(Publisher.register(details("後から登録"), NOW), 0))
        .isInstanceOf(VersionConflictException.class);
    assertThat(savedName()).isEqualTo("先に登録");
  }

  @Test
  void 読んだあとにほかで変わっていれば上書きしない() {
    Publisher first = Publisher.register(details("最初"), NOW);
    repository.save(first, 0);
    repository.save(first.revise(details("ほかの画面"), NOW), 1);

    Publisher stale = first.revise(details("古い画面"), NOW);
    assertThatThrownBy(() -> repository.save(stale, 1))
        .isInstanceOf(VersionConflictException.class);
    assertThat(savedName()).isEqualTo("ほかの画面");
  }

  private String savedName() {
    return repository.find().orElseThrow().details().name().value();
  }

  private static PublisherDetails details(String name) {
    return new PublisherDetails(
        new LegalName(name),
        Optional.of(new PostalAddress("練習用の住所")),
        new PhoneNumber("+33 1 99 00 00 00"),
        new EmailAddress("contact@example.com"),
        new Siren("123456782"),
        Optional.empty());
  }
}

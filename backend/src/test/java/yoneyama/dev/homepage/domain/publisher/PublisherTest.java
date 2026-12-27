package yoneyama.dev.homepage.domain.publisher;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Instant;
import java.util.Optional;
import org.junit.jupiter.api.Test;

class PublisherTest {

  private static final Instant REGISTERED_AT = Instant.parse("2026-12-01T00:00:00Z");
  private static final Instant REVISED_AT = Instant.parse("2026-12-02T00:00:00Z");

  @Test
  void 登録するとバージョン1になる() {
    Publisher publisher = Publisher.register(details("練習 太郎"), REGISTERED_AT);

    assertThat(publisher.version()).isEqualTo(1);
    assertThat(publisher.updatedAt()).isEqualTo(REGISTERED_AT);
  }

  @Test
  void 改めると元の運営者情報は変えずにバージョンを1つ上げた新しい運営者情報を返す() {
    Publisher registered = Publisher.register(details("練習 太郎"), REGISTERED_AT);

    Publisher revised = registered.revise(details("練習 花子"), REVISED_AT);

    assertThat(revised.version()).isEqualTo(2);
    assertThat(revised.details().name().value()).isEqualTo("練習 花子");
    assertThat(revised.updatedAt()).isEqualTo(REVISED_AT);
    assertThat(registered.version()).isEqualTo(1);
    assertThat(registered.details().name().value()).isEqualTo("練習 太郎");
  }

  @Test
  void 文字列にしても中身を出さない() {
    Publisher publisher = Publisher.register(details("練習 太郎"), REGISTERED_AT);

    assertThat(publisher.toString()).doesNotContain("練習", "example.com", "123456782");
    assertThat(publisher.details().toString()).doesNotContain("練習", "example.com", "123456782");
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

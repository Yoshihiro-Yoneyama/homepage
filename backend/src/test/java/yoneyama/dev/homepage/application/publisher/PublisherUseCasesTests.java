package yoneyama.dev.homepage.application.publisher;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.transaction.annotation.Transactional;
import yoneyama.dev.homepage.TestcontainersConfiguration;
import yoneyama.dev.homepage.application.publisher.command.savepublisher.SavePublisher;
import yoneyama.dev.homepage.application.publisher.command.savepublisher.SavePublisherInput;
import yoneyama.dev.homepage.application.publisher.query.findpublisher.FindPublisher;
import yoneyama.dev.homepage.application.publisher.query.findpublisher.FindPublisherOutput;
import yoneyama.dev.homepage.domain.VersionConflictException;

@SpringBootTest
@Import(TestcontainersConfiguration.class)
@Transactional
class PublisherUseCasesTests {

  @Autowired SavePublisher savePublisher;

  @Autowired FindPublisher findPublisher;

  @Test
  void 登録する前は見つからない() {
    assertThatThrownBy(findPublisher::execute).isInstanceOf(PublisherNotFoundException.class);
  }

  @Test
  void 初めて保存するとバージョン1で登録され保存した内容を読み戻せる() {
    assertThat(savePublisher.execute(input(0, "練習 太郎", Optional.of("FR11123456782"))).version())
        .isEqualTo(1);

    FindPublisherOutput publisher = findPublisher.execute();
    assertThat(publisher.version()).isEqualTo(1);
    assertThat(publisher.name()).isEqualTo("練習 太郎");
    assertThat(publisher.address()).hasValue("練習用の住所\n2 行目");
    assertThat(publisher.phone()).isEqualTo("+33 1 99 00 00 00");
    assertThat(publisher.email()).isEqualTo("contact@example.com");
    assertThat(publisher.siren()).isEqualTo("123456782");
    assertThat(publisher.vatNumber()).hasValue("FR11123456782");
  }

  @Test
  void 保存し直すとバージョンが1つ上がりTVA番号を消せる() {
    savePublisher.execute(input(0, "練習 太郎", Optional.of("FR11123456782")));

    assertThat(savePublisher.execute(input(1, "練習 花子", Optional.empty())).version()).isEqualTo(2);
    FindPublisherOutput publisher = findPublisher.execute();
    assertThat(publisher.name()).isEqualTo("練習 花子");
    assertThat(publisher.vatNumber()).isEmpty();
  }

  @Test
  void 住所がなくても登録でき後から入れられる() {
    savePublisher.execute(input(0, "練習 太郎", Optional.empty(), Optional.empty()));
    assertThat(findPublisher.execute().address()).isEmpty();

    savePublisher.execute(input(1, "練習 太郎", Optional.of("練習用の住所"), Optional.empty()));
    assertThat(findPublisher.execute().address()).hasValue("練習用の住所");

    savePublisher.execute(input(2, "練習 太郎", Optional.empty(), Optional.empty()));
    assertThat(findPublisher.execute().address()).isEmpty();
  }

  @Test
  void 画面が表示したあとに変わっていれば保存しない() {
    assertThatThrownBy(() -> savePublisher.execute(input(1, "練習 太郎", Optional.empty())))
        .isInstanceOf(VersionConflictException.class);
    savePublisher.execute(input(0, "練習 太郎", Optional.empty()));

    assertThatThrownBy(() -> savePublisher.execute(input(0, "別の画面", Optional.empty())))
        .isInstanceOf(VersionConflictException.class);
    assertThat(findPublisher.execute().name()).isEqualTo("練習 太郎");
  }

  private static SavePublisherInput input(
      int expectedVersion, String name, Optional<String> vatNumber) {
    return input(expectedVersion, name, Optional.of("練習用の住所\n2 行目"), vatNumber);
  }

  private static SavePublisherInput input(
      int expectedVersion, String name, Optional<String> address, Optional<String> vatNumber) {
    return new SavePublisherInput(
        expectedVersion,
        name,
        address,
        "+33 1 99 00 00 00",
        "contact@example.com",
        "123 456 782",
        vatNumber);
  }
}

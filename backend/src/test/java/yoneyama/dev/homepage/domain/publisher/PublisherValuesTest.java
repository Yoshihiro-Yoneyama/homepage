package yoneyama.dev.homepage.domain.publisher;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatNoException;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import yoneyama.dev.homepage.domain.InvalidValueException;

class PublisherValuesTest {

  private static final Siren SIREN = new Siren("123456782");

  @Test
  void 氏名は前後の空白を除いて1から100文字() {
    assertThat(new LegalName("  練習 太郎  ").value()).isEqualTo("練習 太郎");
    assertThatNoException().isThrownBy(() -> new LegalName("あ".repeat(100)));
    assertInvalid("name", () -> new LegalName("あ".repeat(101)));
    assertInvalid("name", () -> new LegalName("   "));
  }

  @Test
  void 住所は改行を含んでよく1から300文字() {
    assertThat(new PostalAddress(" 1 行目\n2 行目 ").value()).isEqualTo("1 行目\n2 行目");
    assertThatNoException().isThrownBy(() -> new PostalAddress("あ".repeat(300)));
    assertInvalid("address", () -> new PostalAddress("あ".repeat(301)));
    assertInvalid("address", () -> new PostalAddress(" \n "));
  }

  @ParameterizedTest
  @ValueSource(
      strings = {
        "+33 1 99 00 00 00",
        "+33199000000",
        "+81 3 0000 0000",
        "+500 12345",
        "+123456789012345"
      })
  void 電話番号は国番号で始まる8から15桁の数字を受け付ける(String value) {
    assertThat(new PhoneNumber(value).value()).isEqualTo(value);
  }

  @ParameterizedTest
  @ValueSource(strings = {"", "01 99 00 00 00", "+33", "+33 1 99 00 00 00 ext", "tel:+33199000000"})
  void 電話番号は国番号のない形と数字以外を含む形を受け付けない(String value) {
    assertInvalid("phone", () -> new PhoneNumber(value));
  }

  @ParameterizedTest
  @ValueSource(strings = {"+3      3", "+1234567", "+1234567890123456", "+1 234 567 890 123 456"})
  void 電話番号は空白を除いた数字が8桁より少ないか15桁より多ければ受け付けない(String value) {
    assertInvalid("phone", () -> new PhoneNumber(value));
  }

  @Test
  void 電話番号は空白を含めて26文字まで() {
    assertThatNoException().isThrownBy(() -> new PhoneNumber("+33 1 2 3 4 5 6 7 8 9 0123"));
    assertInvalid("phone", () -> new PhoneNumber("+33 1 2 3 4 5 6 7 8 9 0 1 2 3"));
  }

  @ParameterizedTest
  @ValueSource(strings = {"contact@example.com", "first.last+site@mail.example.com"})
  void メールアドレスを受け付ける(String value) {
    assertThat(new EmailAddress(value).value()).isEqualTo(value);
  }

  @ParameterizedTest
  @ValueSource(
      strings = {
        "",
        "contact",
        "contact@example",
        "a b@example.com",
        "contact@example.com?subject=x",
        "a@example.com,b@example.com"
      })
  void メールアドレスの形でない値とほかの宛先や件名を含む値を受け付けない(String value) {
    assertInvalid("email", () -> new EmailAddress(value));
  }

  @Test
  void SIRENは空白を除いた9桁の数字() {
    assertThat(new Siren(" 123 456 782 ").value()).isEqualTo("123456782");
    assertInvalid("siren", () -> new Siren("12345678"));
    assertInvalid("siren", () -> new Siren("12345678200010"));
    assertInvalid("siren", () -> new Siren("ABCDEFGHI"));
  }

  @Test
  void SIRENは検査用の数字が合わなければ受け付けない() {
    assertInvalid("siren", () -> new Siren("123456789"));
    assertInvalid("siren", () -> new Siren("123456728"));
  }

  @Test
  void TVA番号は空白を除き大文字にそろえる() {
    assertThat(new VatNumber("fr 11 123 456 782").value()).isEqualTo("FR11123456782");
    assertInvalid("vatNumber", () -> new VatNumber("123456782"));
    assertInvalid("vatNumber", () -> new VatNumber("DE123456782"));
  }

  @Test
  void TVA番号は検査用の2桁がSIRENから計算した値と合わなければ受け付けない() {
    assertInvalid("vatNumber", () -> new VatNumber("FR00123456782"));
    assertInvalid("vatNumber", () -> new VatNumber("FR12123456782"));
    assertInvalid("vatNumber", () -> new VatNumber("FRZZ123456782"));
  }

  @Test
  void TVA番号はなくてもよくあればSIRENと同じ事業者のものにする() {
    assertThat(details(Optional.empty()).vatNumber()).isEmpty();
    assertThatNoException().isThrownBy(() -> details(Optional.of(new VatNumber("FR11123456782"))));
    assertInvalid("vatNumber", () -> details(Optional.of(new VatNumber("FR05987654321"))));
  }

  private static PublisherDetails details(Optional<VatNumber> vatNumber) {
    return new PublisherDetails(
        new LegalName("練習 太郎"),
        Optional.of(new PostalAddress("練習用の住所")),
        new PhoneNumber("+33 1 99 00 00 00"),
        new EmailAddress("contact@example.com"),
        SIREN,
        vatNumber);
  }

  private static void assertInvalid(String valueName, Runnable creation) {
    assertThatThrownBy(creation::run)
        .isInstanceOfSatisfying(
            InvalidValueException.class, e -> assertThat(e.valueName()).isEqualTo(valueName));
  }
}

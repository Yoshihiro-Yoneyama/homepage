package yoneyama.dev.homepage.domain.publisher;

import java.util.Objects;
import java.util.Optional;
import yoneyama.dev.homepage.domain.InvalidValueException;

public record PublisherDetails(
    LegalName name,
    Optional<PostalAddress> address,
    PhoneNumber phone,
    EmailAddress email,
    Siren siren,
    Optional<VatNumber> vatNumber) {

  public PublisherDetails {
    Objects.requireNonNull(name, "name");
    Objects.requireNonNull(address, "address");
    Objects.requireNonNull(phone, "phone");
    Objects.requireNonNull(email, "email");
    Objects.requireNonNull(siren, "siren");
    Objects.requireNonNull(vatNumber, "vatNumber");
    if (vatNumber.filter(number -> !number.belongsTo(siren)).isPresent()) {
      throw new InvalidValueException("vatNumber", "TVA 番号の終わりの 9 桁は SIREN と同じにします");
    }
  }

  @Override
  public String toString() {
    return "PublisherDetails[]";
  }
}

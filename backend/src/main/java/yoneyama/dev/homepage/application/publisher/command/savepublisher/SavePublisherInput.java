package yoneyama.dev.homepage.application.publisher.command.savepublisher;

import java.util.Objects;
import java.util.Optional;

public record SavePublisherInput(
    int expectedVersion,
    String name,
    Optional<String> address,
    String phone,
    String email,
    String siren,
    Optional<String> vatNumber) {

  public SavePublisherInput {
    Objects.requireNonNull(name, "name");
    Objects.requireNonNull(address, "address");
    Objects.requireNonNull(phone, "phone");
    Objects.requireNonNull(email, "email");
    Objects.requireNonNull(siren, "siren");
    Objects.requireNonNull(vatNumber, "vatNumber");
  }

  @Override
  public String toString() {
    return "SavePublisherInput[expectedVersion=%d]".formatted(expectedVersion);
  }
}

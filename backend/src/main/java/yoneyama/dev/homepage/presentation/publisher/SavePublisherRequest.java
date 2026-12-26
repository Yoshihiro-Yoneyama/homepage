package yoneyama.dev.homepage.presentation.publisher;

import jakarta.validation.constraints.NotNull;
import org.jspecify.annotations.Nullable;

public record SavePublisherRequest(
    @NotNull @Nullable String name,
    @NotNull @Nullable String address,
    @NotNull @Nullable String phone,
    @NotNull @Nullable String email,
    @NotNull @Nullable String siren,
    @Nullable String vatNumber) {

  @Override
  public String toString() {
    return "SavePublisherRequest[]";
  }
}

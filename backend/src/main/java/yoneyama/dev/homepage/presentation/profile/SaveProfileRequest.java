package yoneyama.dev.homepage.presentation.profile;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import java.util.List;
import org.jspecify.annotations.Nullable;

public record SaveProfileRequest(
    @NotNull @Nullable Integer version,
    @NotNull @Nullable String name,
    @NotNull @Nullable String bio,
    @NotNull @Nullable List<@NotNull @Valid LinkRequest> links,
    @NotNull @Nullable List<@NotNull @Valid CareerEntryRequest> career) {

  public record LinkRequest(@NotNull @Nullable String label, @NotNull @Nullable String url) {
  }

  public record CareerEntryRequest(
      @NotNull @Nullable String start,
      @Nullable String end,
      @NotNull @Nullable String organization,
      @NotNull @Nullable String role,
      @NotNull @Nullable String description) {
  }
}

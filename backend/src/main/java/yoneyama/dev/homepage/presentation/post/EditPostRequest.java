package yoneyama.dev.homepage.presentation.post;

import jakarta.validation.constraints.NotNull;
import java.util.List;
import org.jspecify.annotations.Nullable;

public record EditPostRequest(
    @NotNull @Nullable Integer version,
    @NotNull @Nullable String slug,
    @NotNull @Nullable String title,
    @NotNull @Nullable String body,
    @NotNull @Nullable List<@NotNull String> tags) {
}

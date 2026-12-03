package yoneyama.dev.homepage.presentation.post;

import jakarta.validation.constraints.NotNull;
import org.jspecify.annotations.Nullable;

public record VersionRequest(@NotNull @Nullable Integer version) {
}

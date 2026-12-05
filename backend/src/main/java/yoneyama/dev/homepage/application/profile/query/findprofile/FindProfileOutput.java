package yoneyama.dev.homepage.application.profile.query.findprofile;

import java.time.Instant;
import java.util.List;
import java.util.Objects;
import org.jspecify.annotations.Nullable;

public record FindProfileOutput(int version, String name, String bio, List<Link> links, List<CareerEntry> career, Instant updatedAt) {

  public FindProfileOutput {
    Objects.requireNonNull(name, "name");
    Objects.requireNonNull(bio, "bio");
    links = List.copyOf(Objects.requireNonNull(links, "links"));
    career = List.copyOf(Objects.requireNonNull(career, "career"));
    Objects.requireNonNull(updatedAt, "updatedAt");
  }

  @Override
  public String toString() {
    return "FindProfileOutput[version=%d]".formatted(version);
  }

  public record Link(String label, String url) {
  }

  public record CareerEntry(String start, @Nullable String end, String organization, String role, String description) {
  }
}

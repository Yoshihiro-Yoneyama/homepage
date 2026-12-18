package yoneyama.dev.homepage.presentation.profile;

import java.time.Instant;
import java.util.List;
import org.jspecify.annotations.Nullable;
import yoneyama.dev.homepage.application.profile.query.findprofile.FindProfileOutput;

public record ProfileResponse(
    String name, String bio, List<Link> links, List<CareerEntry> career, Instant updatedAt) {

  static ProfileResponse from(FindProfileOutput profile) {
    return new ProfileResponse(
        profile.name(),
        profile.bio(),
        profile.links().stream().map(link -> new Link(link.label(), link.url())).toList(),
        profile.career().stream()
            .map(entry ->
                new CareerEntry(
                    entry.start(),
                    entry.end().orElse(null),
                    entry.organization(),
                    entry.role(),
                    entry.description()))
            .toList(),
        profile.updatedAt());
  }

  public record Link(String label, String url) {}

  public record CareerEntry(
      String start, @Nullable String end, String organization, String role, String description) {}
}

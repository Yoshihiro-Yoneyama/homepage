package yoneyama.dev.homepage.application.profile.command.saveprofile;

import java.util.List;
import java.util.Objects;
import java.util.Optional;

public record SaveProfileInput(
    int expectedVersion, String name, String bio, List<Link> links, List<CareerEntry> career) {

  public SaveProfileInput {
    Objects.requireNonNull(name, "name");
    Objects.requireNonNull(bio, "bio");
    links = List.copyOf(Objects.requireNonNull(links, "links"));
    career = List.copyOf(Objects.requireNonNull(career, "career"));
  }

  public record Link(String label, String url) {

    public Link {
      Objects.requireNonNull(label, "label");
      Objects.requireNonNull(url, "url");
    }
  }

  public record CareerEntry(
      String start, Optional<String> end, String organization, String role, String description) {

    public CareerEntry {
      Objects.requireNonNull(start, "start");
      Objects.requireNonNull(end, "end");
      Objects.requireNonNull(organization, "organization");
      Objects.requireNonNull(role, "role");
      Objects.requireNonNull(description, "description");
    }
  }
}

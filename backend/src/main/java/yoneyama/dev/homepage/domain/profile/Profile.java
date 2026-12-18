package yoneyama.dev.homepage.domain.profile;

import java.time.Instant;
import java.util.Objects;
import yoneyama.dev.homepage.domain.Aggregate;

public final class Profile implements Aggregate {

  private final int version;
  private final DisplayName name;
  private final Bio bio;
  private final ProfileLinks links;
  private final Career career;
  private final Instant updatedAt;

  public Profile(
      int version,
      DisplayName name,
      Bio bio,
      ProfileLinks links,
      Career career,
      Instant updatedAt) {
    if (version < 1) {
      throw new IllegalArgumentException("バージョンは 1 以上にします");
    }
    this.version = version;
    this.name = Objects.requireNonNull(name, "name");
    this.bio = Objects.requireNonNull(bio, "bio");
    this.links = Objects.requireNonNull(links, "links");
    this.career = Objects.requireNonNull(career, "career");
    this.updatedAt = Objects.requireNonNull(updatedAt, "updatedAt");
  }

  public static Profile register(
      DisplayName name, Bio bio, ProfileLinks links, Career career, Instant now) {
    return new Profile(1, name, bio, links, career, now);
  }

  public Profile revise(DisplayName name, Bio bio, ProfileLinks links, Career career, Instant now) {
    return new Profile(version + 1, name, bio, links, career, now);
  }

  public int version() {
    return version;
  }

  public DisplayName name() {
    return name;
  }

  public Bio bio() {
    return bio;
  }

  public ProfileLinks links() {
    return links;
  }

  public Career career() {
    return career;
  }

  public Instant updatedAt() {
    return updatedAt;
  }

  @Override
  public String toString() {
    return "Profile[version=%d]".formatted(version);
  }
}

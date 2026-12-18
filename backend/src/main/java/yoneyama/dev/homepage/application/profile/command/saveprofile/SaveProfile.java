package yoneyama.dev.homepage.application.profile.command.saveprofile;

import java.time.Clock;
import java.time.Instant;
import java.time.YearMonth;
import java.time.format.DateTimeParseException;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import yoneyama.dev.homepage.domain.InvalidValueException;
import yoneyama.dev.homepage.domain.VersionConflictException;
import yoneyama.dev.homepage.domain.profile.Bio;
import yoneyama.dev.homepage.domain.profile.Career;
import yoneyama.dev.homepage.domain.profile.CareerEntry;
import yoneyama.dev.homepage.domain.profile.DisplayName;
import yoneyama.dev.homepage.domain.profile.Profile;
import yoneyama.dev.homepage.domain.profile.ProfileLink;
import yoneyama.dev.homepage.domain.profile.ProfileLinks;
import yoneyama.dev.homepage.domain.profile.ProfileRepository;

@Service
@RequiredArgsConstructor
public class SaveProfile {

  private static final String AGGREGATE_NAME = "Profile";

  private final ProfileRepository repository;
  private final Clock clock;

  @Transactional
  public SaveProfileOutput execute(SaveProfileInput input) {
    DisplayName name = new DisplayName(input.name());
    Bio bio = new Bio(input.bio());
    ProfileLinks links =
        new ProfileLinks(
            input.links().stream().map(link -> ProfileLink.of(link.label(), link.url())).toList());
    Career career = new Career(input.career().stream().map(SaveProfile::toCareerEntry).toList());
    Instant now = clock.instant();

    Optional<Profile> current = repository.find();
    int currentVersion = current.map(Profile::version).orElse(0);
    if (input.expectedVersion() != currentVersion) {
      throw new VersionConflictException(AGGREGATE_NAME, input.expectedVersion(), currentVersion);
    }
    Profile saved =
        current
            .map(profile -> profile.revise(name, bio, links, career, now))
            .orElseGet(() -> Profile.register(name, bio, links, career, now));
    repository.save(saved, currentVersion);
    return new SaveProfileOutput(saved.version());
  }

  private static CareerEntry toCareerEntry(SaveProfileInput.CareerEntry entry) {
    return new CareerEntry(
        parseYearMonth(entry.start()),
        entry.end().map(SaveProfile::parseYearMonth),
        entry.organization(),
        entry.role(),
        entry.description());
  }

  private static YearMonth parseYearMonth(String value) {
    try {
      return YearMonth.parse(value);
    } catch (DateTimeParseException e) {
      throw new InvalidValueException("career", "経歴の年月は 2020-04 の形にします");
    }
  }
}

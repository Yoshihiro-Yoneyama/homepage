package yoneyama.dev.homepage.application.profile.query.findprofile;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import yoneyama.dev.homepage.application.profile.ProfileNotFoundException;
import yoneyama.dev.homepage.domain.profile.Profile;
import yoneyama.dev.homepage.domain.profile.ProfileRepository;

@Service
@RequiredArgsConstructor
public class FindProfile {

  private final ProfileRepository repository;

  @Transactional(readOnly = true)
  public FindProfileOutput execute() {
    return repository.find().map(FindProfile::toOutput).orElseThrow(ProfileNotFoundException::new);
  }

  private static FindProfileOutput toOutput(Profile profile) {
    return new FindProfileOutput(
        profile.version(),
        profile.name().value(),
        profile.bio().markdown(),
        profile.links().values().stream()
            .map(link -> new FindProfileOutput.Link(link.label(), link.url().toString()))
            .toList(),
        profile.career().entries().stream()
            .map(entry ->
                new FindProfileOutput.CareerEntry(
                    entry.start().toString(),
                    entry.end().map(Object::toString),
                    entry.organization(),
                    entry.role(),
                    entry.description()))
            .toList(),
        profile.updatedAt());
  }
}

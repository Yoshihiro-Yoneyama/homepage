package yoneyama.dev.homepage.domain.profile;

import java.util.Optional;

public interface ProfileRepository {

  Optional<Profile> find();

  void save(Profile profile, int expectedVersion);
}

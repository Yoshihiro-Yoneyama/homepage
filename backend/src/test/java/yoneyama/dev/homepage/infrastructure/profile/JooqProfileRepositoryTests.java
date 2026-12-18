package yoneyama.dev.homepage.infrastructure.profile;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.transaction.annotation.Transactional;
import yoneyama.dev.homepage.TestcontainersConfiguration;
import yoneyama.dev.homepage.domain.VersionConflictException;
import yoneyama.dev.homepage.domain.profile.Bio;
import yoneyama.dev.homepage.domain.profile.Career;
import yoneyama.dev.homepage.domain.profile.DisplayName;
import yoneyama.dev.homepage.domain.profile.Profile;
import yoneyama.dev.homepage.domain.profile.ProfileLinks;
import yoneyama.dev.homepage.domain.profile.ProfileRepository;

@SpringBootTest
@Import(TestcontainersConfiguration.class)
@Transactional
class JooqProfileRepositoryTests {

  private static final Instant NOW = Instant.parse("2026-12-06T00:00:00Z");

  @Autowired ProfileRepository repository;

  @Test
  void 同時に初めて登録しても2つ目は競合にして1件だけにする() {
    repository.save(registered("先に登録"), 0);

    assertThatThrownBy(() -> repository.save(registered("後から登録"), 0))
        .isInstanceOf(VersionConflictException.class);
    assertThat(repository.find().orElseThrow().name().value()).isEqualTo("先に登録");
  }

  @Test
  void 読んだあとにほかで変わっていれば上書きしない() {
    Profile first = registered("最初");
    repository.save(first, 0);
    repository.save(
        first.revise(
            new DisplayName("ほかの画面"),
            new Bio(""),
            new ProfileLinks(List.of()),
            new Career(List.of()),
            NOW),
        1);

    Profile stale =
        first.revise(
            new DisplayName("古い画面"),
            new Bio(""),
            new ProfileLinks(List.of()),
            new Career(List.of()),
            NOW);
    assertThatThrownBy(() -> repository.save(stale, 1))
        .isInstanceOf(VersionConflictException.class);
    assertThat(repository.find().orElseThrow().name().value()).isEqualTo("ほかの画面");
  }

  private static Profile registered(String name) {
    return Profile.register(
        new DisplayName(name),
        new Bio(""),
        new ProfileLinks(List.of()),
        new Career(List.of()),
        NOW);
  }
}

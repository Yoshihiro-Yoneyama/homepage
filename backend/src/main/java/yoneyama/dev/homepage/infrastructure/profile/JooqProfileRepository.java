package yoneyama.dev.homepage.infrastructure.profile;

import static yoneyama.dev.homepage.jooq.homepage_profile.Tables.PROFILE;

import java.time.ZoneOffset;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.jooq.DSLContext;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import yoneyama.dev.homepage.domain.VersionConflictException;
import yoneyama.dev.homepage.domain.profile.Bio;
import yoneyama.dev.homepage.domain.profile.DisplayName;
import yoneyama.dev.homepage.domain.profile.Profile;
import yoneyama.dev.homepage.domain.profile.ProfileRepository;

@Repository
@RequiredArgsConstructor
public class JooqProfileRepository implements ProfileRepository {

  private static final short SINGLETON_ID = 1;
  private static final String AGGREGATE_NAME = "Profile";

  private final DSLContext dsl;
  private final ProfileJson json = new ProfileJson();

  @Override
  public Optional<Profile> find() {
    return dsl.selectFrom(PROFILE)
        .where(PROFILE.ID.eq(SINGLETON_ID))
        .fetchOptional(row ->
            new Profile(
                row.getVersion(),
                new DisplayName(row.getName()),
                new Bio(row.getBio()),
                json.toLinks(row.getLinks()),
                json.toCareer(row.getCareer()),
                row.getUpdatedAt().toInstant()));
  }

  @Override
  @Transactional(propagation = Propagation.MANDATORY)
  public void save(Profile profile, int expectedVersion) {
    int written = expectedVersion == 0 ? insert(profile) : update(profile, expectedVersion);
    if (written != 1) {
      throw new VersionConflictException(AGGREGATE_NAME, expectedVersion, currentVersion());
    }
  }

  private int insert(Profile profile) {
    return dsl.insertInto(PROFILE)
        .set(PROFILE.ID, SINGLETON_ID)
        .set(PROFILE.VERSION, profile.version())
        .set(PROFILE.NAME, profile.name().value())
        .set(PROFILE.BIO, profile.bio().markdown())
        .set(PROFILE.LINKS, json.toJson(profile.links()))
        .set(PROFILE.CAREER, json.toJson(profile.career()))
        .set(PROFILE.UPDATED_AT, profile.updatedAt().atOffset(ZoneOffset.UTC))
        .onConflictDoNothing()
        .execute();
  }

  private int update(Profile profile, int expectedVersion) {
    return dsl.update(PROFILE)
        .set(PROFILE.VERSION, profile.version())
        .set(PROFILE.NAME, profile.name().value())
        .set(PROFILE.BIO, profile.bio().markdown())
        .set(PROFILE.LINKS, json.toJson(profile.links()))
        .set(PROFILE.CAREER, json.toJson(profile.career()))
        .set(PROFILE.UPDATED_AT, profile.updatedAt().atOffset(ZoneOffset.UTC))
        .where(PROFILE.ID.eq(SINGLETON_ID).and(PROFILE.VERSION.eq(expectedVersion)))
        .execute();
  }

  private int currentVersion() {
    return dsl.select(PROFILE.VERSION)
        .from(PROFILE)
        .where(PROFILE.ID.eq(SINGLETON_ID))
        .fetchOptional(PROFILE.VERSION)
        .orElse(0);
  }
}

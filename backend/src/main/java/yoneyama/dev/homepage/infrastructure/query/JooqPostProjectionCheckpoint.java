package yoneyama.dev.homepage.infrastructure.query;

import static yoneyama.dev.homepage.jooq.homepage_query.Tables.PROJECTION_CHECKPOINTS;

import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Optional;
import java.util.OptionalLong;
import lombok.RequiredArgsConstructor;
import org.jooq.DSLContext;
import org.jooq.Record1;
import org.jooq.SelectConditionStep;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import yoneyama.dev.homepage.application.post.projection.PostProjectionCheckpoint;

@Component
@RequiredArgsConstructor
@Transactional(propagation = Propagation.MANDATORY)
public class JooqPostProjectionCheckpoint implements PostProjectionCheckpoint {

  static final String NAME = "posts_v2";
  private static final int FAILURE_MAX_LENGTH = 200;

  private final DSLContext dsl;

  @Override
  public OptionalLong readIfRunnable() {
    return toOptionalLong(selectRunnablePosition().fetchOptional(PROJECTION_CHECKPOINTS.POSITION));
  }

  @Override
  public OptionalLong lockIfRunnable() {
    return toOptionalLong(
        selectRunnablePosition()
            .forUpdate()
            .skipLocked()
            .fetchOptional(PROJECTION_CHECKPOINTS.POSITION));
  }

  @Override
  public void advanceTo(long position) {
    dsl.update(PROJECTION_CHECKPOINTS)
        .set(PROJECTION_CHECKPOINTS.POSITION, position)
        .where(PROJECTION_CHECKPOINTS.NAME.eq(NAME))
        .execute();
  }

  @Override
  public void halt(Instant failedAt, String failure) {
    dsl.update(PROJECTION_CHECKPOINTS)
        .set(PROJECTION_CHECKPOINTS.FAILED_AT, failedAt.atOffset(ZoneOffset.UTC))
        .set(
            PROJECTION_CHECKPOINTS.FAILURE,
            failure.substring(0, Math.min(failure.length(), FAILURE_MAX_LENGTH)))
        .where(PROJECTION_CHECKPOINTS.NAME.eq(NAME).and(PROJECTION_CHECKPOINTS.FAILED_AT.isNull()))
        .execute();
  }

  @Override
  public boolean isBuilt() {
    return dsl.fetchExists(
        PROJECTION_CHECKPOINTS,
        PROJECTION_CHECKPOINTS.NAME.eq(NAME).and(PROJECTION_CHECKPOINTS.BUILT_AT.isNotNull()));
  }

  @Override
  public void markBuilt(Instant builtAt) {
    dsl.update(PROJECTION_CHECKPOINTS)
        .set(PROJECTION_CHECKPOINTS.BUILT_AT, builtAt.atOffset(ZoneOffset.UTC))
        .where(PROJECTION_CHECKPOINTS.NAME.eq(NAME).and(PROJECTION_CHECKPOINTS.BUILT_AT.isNull()))
        .execute();
  }

  @Override
  public boolean resume() {
    int resumed =
        dsl.update(PROJECTION_CHECKPOINTS)
            .setNull(PROJECTION_CHECKPOINTS.FAILED_AT)
            .setNull(PROJECTION_CHECKPOINTS.FAILURE)
            .where(
                PROJECTION_CHECKPOINTS
                    .NAME
                    .eq(NAME)
                    .and(PROJECTION_CHECKPOINTS.FAILED_AT.isNotNull()))
            .execute();
    return resumed == 1;
  }

  private SelectConditionStep<Record1<Long>> selectRunnablePosition() {
    return dsl.select(PROJECTION_CHECKPOINTS.POSITION)
        .from(PROJECTION_CHECKPOINTS)
        .where(PROJECTION_CHECKPOINTS.NAME.eq(NAME).and(PROJECTION_CHECKPOINTS.FAILED_AT.isNull()));
  }

  private static OptionalLong toOptionalLong(Optional<Long> position) {
    return position.map(OptionalLong::of).orElseGet(OptionalLong::empty);
  }
}

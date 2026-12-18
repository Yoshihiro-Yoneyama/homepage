package yoneyama.dev.homepage.application.post.projection.resumepostprojection;

import static org.assertj.core.api.Assertions.assertThat;
import static yoneyama.dev.homepage.jooq.homepage_query.Tables.PROJECTION_CHECKPOINTS;

import org.jooq.DSLContext;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import yoneyama.dev.homepage.TestcontainersConfiguration;
import yoneyama.dev.homepage.application.post.projection.haltpostprojection.HaltPostProjection;
import yoneyama.dev.homepage.application.post.projection.haltpostprojection.HaltPostProjectionInput;
import yoneyama.dev.homepage.jooq.homepage_query.tables.records.ProjectionCheckpointsRecord;

@SpringBootTest(properties = "homepage.projection.auto-run=false")
@Import(TestcontainersConfiguration.class)
class ResumePostProjectionTests {

  @Autowired ResumePostProjection resumePostProjection;

  @Autowired HaltPostProjection haltPostProjection;

  @Autowired DSLContext dsl;

  @AfterEach
  void clearHalt() {
    resumePostProjection.execute();
  }

  @Test
  void 止まっていれば失敗の記録を消して止まっていたことを返す() {
    haltPostProjection.execute(new HaltPostProjectionInput("java.lang.IllegalStateException"));

    assertThat(resumePostProjection.execute()).isEqualTo(new ResumePostProjectionOutput(true));

    ProjectionCheckpointsRecord row = checkpointRow();
    assertThat(row.getFailedAt()).isNull();
    assertThat(row.getFailure()).isNull();
  }

  @Test
  void 止まっていなければ何もしない() {
    long position = checkpointRow().getPosition();

    assertThat(resumePostProjection.execute()).isEqualTo(new ResumePostProjectionOutput(false));

    assertThat(checkpointRow().getPosition()).isEqualTo(position);
  }

  private ProjectionCheckpointsRecord checkpointRow() {
    return dsl.selectFrom(PROJECTION_CHECKPOINTS)
        .where(PROJECTION_CHECKPOINTS.NAME.eq("posts_v2"))
        .fetchSingle();
  }
}

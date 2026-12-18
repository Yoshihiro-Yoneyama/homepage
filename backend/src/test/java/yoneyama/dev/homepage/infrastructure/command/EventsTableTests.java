package yoneyama.dev.homepage.infrastructure.command;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static yoneyama.dev.homepage.jooq.homepage_command.Tables.EVENTS;

import java.time.OffsetDateTime;
import java.util.UUID;
import org.jooq.DSLContext;
import org.jooq.JSONB;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.transaction.annotation.Transactional;
import yoneyama.dev.homepage.TestcontainersConfiguration;

@SpringBootTest
@Import(TestcontainersConfiguration.class)
@Transactional
class EventsTableTests {

  @Autowired DSLContext dsl;

  @Test
  void payloadをjsonbとして保存して読み戻せる() {
    UUID aggregateId = UUID.randomUUID();
    insertEvent(aggregateId, 1);

    var record = dsl.selectFrom(EVENTS).where(EVENTS.AGGREGATE_ID.eq(aggregateId)).fetchSingle();

    assertThat(record.getPayload()).isEqualTo(JSONB.valueOf("{\"title\": \"hello\"}"));
    assertThat(record.getPosition()).isPositive();
  }

  @Test
  void 同じ集約に同じバージョンのイベントは追記できない() {
    UUID aggregateId = UUID.randomUUID();
    insertEvent(aggregateId, 1);

    assertThatThrownBy(() -> insertEvent(aggregateId, 1)).isInstanceOf(DuplicateKeyException.class);
  }

  @Test
  void イベントは更新できない() {
    UUID aggregateId = UUID.randomUUID();
    insertEvent(aggregateId, 1);

    assertThatThrownBy(() ->
            dsl.update(EVENTS)
                .set(EVENTS.EVENT_TYPE, "Changed")
                .where(EVENTS.AGGREGATE_ID.eq(aggregateId))
                .execute())
        .hasMessageContaining("append-only");
  }

  @Test
  void イベントは削除できない() {
    UUID aggregateId = UUID.randomUUID();
    insertEvent(aggregateId, 1);

    assertThatThrownBy(
            () -> dsl.deleteFrom(EVENTS).where(EVENTS.AGGREGATE_ID.eq(aggregateId)).execute())
        .hasMessageContaining("append-only");
  }

  @Test
  void イベントのテーブルは空にできない() {
    assertThatThrownBy(() -> dsl.truncate(EVENTS).execute()).hasMessageContaining("append-only");
  }

  private void insertEvent(UUID aggregateId, int version) {
    dsl.insertInto(EVENTS)
        .set(EVENTS.AGGREGATE_TYPE, "Post")
        .set(EVENTS.AGGREGATE_ID, aggregateId)
        .set(EVENTS.VERSION, version)
        .set(EVENTS.EVENT_TYPE, "PostDrafted")
        .set(EVENTS.EVENT_VERSION, 1)
        .set(EVENTS.PAYLOAD, JSONB.valueOf("{\"title\": \"hello\"}"))
        .set(EVENTS.OCCURRED_AT, OffsetDateTime.now())
        .execute();
  }
}

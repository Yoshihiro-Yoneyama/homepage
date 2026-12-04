package yoneyama.dev.homepage.infrastructure.command;

import static yoneyama.dev.homepage.jooq.homepage_command.Tables.EVENTS;

import java.util.List;
import lombok.RequiredArgsConstructor;
import org.jooq.DSLContext;
import org.springframework.stereotype.Component;
import yoneyama.dev.homepage.application.post.projection.PostEventStream;
import yoneyama.dev.homepage.application.post.projection.StoredPostEvent;

@Component
@RequiredArgsConstructor
public class JooqPostEventStream implements PostEventStream {

  private final DSLContext dsl;
  private final PostEventSerializer serializer = new PostEventSerializer();

  @Override
  public List<StoredPostEvent> readAfter(long position, int limit) {
    return dsl.selectFrom(EVENTS)
        .where(EVENTS.AGGREGATE_TYPE.eq(JooqPostRepository.AGGREGATE_TYPE).and(EVENTS.POSITION.gt(position)))
        .orderBy(EVENTS.POSITION)
        .limit(limit)
        .fetch(row -> new StoredPostEvent(row.getPosition(), row.getVersion(), serializer.deserialize(row)));
  }
}

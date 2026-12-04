package yoneyama.dev.homepage.application.post.projection;

import java.util.List;

public interface PostEventStream {

  boolean hasEventsAfter(long position);

  List<StoredPostEvent> readAfter(long position, int limit);
}

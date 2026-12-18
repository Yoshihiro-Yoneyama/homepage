package yoneyama.dev.homepage.application.post.query;

import java.util.List;
import java.util.Objects;
import java.util.Optional;
import java.util.function.Function;

public record CursorPage<T>(List<T> items, Optional<String> nextCursor) {

  public static final int SIZE = 20;

  public CursorPage {
    items = List.copyOf(Objects.requireNonNull(items, "items"));
    Objects.requireNonNull(nextCursor, "nextCursor");
  }

  public static <T, C> CursorPage<T> fetch(
      Optional<C> after, Function<PageRequest<C>, List<T>> fetch, Function<T, String> cursorAfter) {
    List<T> rows = fetch.apply(new PageRequest<>(after, SIZE + 1));
    List<T> items = rows.stream().limit(SIZE).toList();
    Optional<String> nextCursor =
        rows.size() > SIZE ? Optional.of(cursorAfter.apply(items.getLast())) : Optional.empty();
    return new CursorPage<>(items, nextCursor);
  }
}

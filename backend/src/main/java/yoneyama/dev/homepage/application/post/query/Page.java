package yoneyama.dev.homepage.application.post.query;

import java.util.List;
import java.util.Objects;
import java.util.function.BiFunction;

public record Page<T>(List<T> items, boolean hasNext) {

  public static final int SIZE = 20;
  public static final int MAX_NUMBER = 1000;

  public Page {
    items = List.copyOf(Objects.requireNonNull(items, "items"));
  }

  public static <T> Page<T> fetch(int number, BiFunction<Integer, Integer, List<T>> fetchByOffsetAndLimit) {
    if (number < 1 || number > MAX_NUMBER) {
      throw new IllegalArgumentException("ページの番号は 1 から %d にします: %d".formatted(MAX_NUMBER, number));
    }
    List<T> rows = fetchByOffsetAndLimit.apply((number - 1) * SIZE, SIZE + 1);
    return new Page<>(rows.stream().limit(SIZE).toList(), rows.size() > SIZE);
  }
}

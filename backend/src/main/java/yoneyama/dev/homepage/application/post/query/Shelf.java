package yoneyama.dev.homepage.application.post.query;

import yoneyama.dev.homepage.domain.InvalidValueException;

public record Shelf(int number) {

  public static final int SIZE = 24;

  public Shelf {
    if (number < 1) {
      throw new InvalidValueException("number", "棚の番号は 1 以上にします");
    }
  }

  public static int countFor(int books) {
    return Math.max(1, Math.ceilDiv(books, SIZE));
  }

  public long offset() {
    return (number - 1L) * SIZE;
  }
}

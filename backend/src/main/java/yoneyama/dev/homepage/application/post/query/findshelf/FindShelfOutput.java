package yoneyama.dev.homepage.application.post.query.findshelf;

import java.util.List;
import java.util.Objects;
import yoneyama.dev.homepage.application.post.query.Book;

public record FindShelfOutput(int number, int count, List<Book> books, List<String> tags) {

  public FindShelfOutput {
    books = List.copyOf(Objects.requireNonNull(books, "books"));
    tags = List.copyOf(Objects.requireNonNull(tags, "tags"));
  }
}

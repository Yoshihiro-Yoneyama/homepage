package yoneyama.dev.homepage.presentation.post;

import java.time.Instant;
import java.util.List;
import yoneyama.dev.homepage.application.post.query.Book;

public record BookResponse(
    String slug, String title, List<String> tags, Instant firstPublishedAt, int length) {

  static BookResponse from(Book book) {
    return new BookResponse(
        book.slug(), book.title(), book.tags(), book.firstPublishedAt(), book.length());
  }
}

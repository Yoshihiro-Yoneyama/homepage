package yoneyama.dev.homepage.presentation.post;

import java.util.List;
import yoneyama.dev.homepage.application.post.query.findshelf.FindShelfOutput;

public record ShelfResponse(int number, int count, List<BookResponse> books, List<String> tags) {

  static ShelfResponse from(FindShelfOutput output) {
    return new ShelfResponse(
        output.number(),
        output.count(),
        output.books().stream().map(BookResponse::from).toList(),
        output.tags());
  }
}

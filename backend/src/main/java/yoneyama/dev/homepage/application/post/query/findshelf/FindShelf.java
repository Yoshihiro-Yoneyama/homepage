package yoneyama.dev.homepage.application.post.query.findshelf;

import java.util.List;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import yoneyama.dev.homepage.application.post.query.Book;
import yoneyama.dev.homepage.application.post.query.PostReadModels;
import yoneyama.dev.homepage.application.post.query.Shelf;
import yoneyama.dev.homepage.domain.post.Tag;

@Service
@RequiredArgsConstructor
public class FindShelf {

  private final PostReadModels readModels;

  @Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
  public FindShelfOutput execute(FindShelfInput input) {
    Optional<Tag> tag = input.tag().map(Tag::new);
    int shelfCount =
        Shelf.countFor(
            tag.map(readModels::countPublishedByTag).orElseGet(readModels::countPublished));
    Shelf shelf = new Shelf(input.number().orElse(shelfCount));
    List<Book> books =
        tag.map(value -> readModels.listBooksByTag(value, shelf))
            .orElseGet(() -> readModels.listBooks(shelf));
    return new FindShelfOutput(shelf.number(), shelfCount, books, readModels.listPublishedTags());
  }
}

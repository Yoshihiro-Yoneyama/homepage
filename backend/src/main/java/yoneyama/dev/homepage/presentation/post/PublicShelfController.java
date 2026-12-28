package yoneyama.dev.homepage.presentation.post;

import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import yoneyama.dev.homepage.application.post.query.findshelf.FindShelf;
import yoneyama.dev.homepage.application.post.query.findshelf.FindShelfInput;
import yoneyama.dev.homepage.presentation.http.PublicCaching;

@RestController
@RequiredArgsConstructor
public class PublicShelfController {

  private final FindShelf findShelf;

  @GetMapping("/api/shelf")
  public ResponseEntity<ShelfResponse> findShelf(
      @RequestParam(required = false) @Nullable Integer number,
      @RequestParam(required = false) @Nullable String tag) {
    return PublicCaching.ok(
        ShelfResponse.from(
            findShelf.execute(
                new FindShelfInput(Optional.ofNullable(number), Optional.ofNullable(tag)))));
  }
}

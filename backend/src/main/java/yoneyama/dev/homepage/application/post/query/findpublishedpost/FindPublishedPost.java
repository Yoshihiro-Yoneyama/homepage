package yoneyama.dev.homepage.application.post.query.findpublishedpost;

import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import yoneyama.dev.homepage.application.post.PostNotFoundException;
import yoneyama.dev.homepage.application.post.query.PostReadModels;
import yoneyama.dev.homepage.domain.InvalidValueException;
import yoneyama.dev.homepage.domain.post.Slug;

@Service
@RequiredArgsConstructor
public class FindPublishedPost {

  private final PostReadModels readModels;

  @Transactional(readOnly = true)
  public FindPublishedPostOutput execute(FindPublishedPostInput input) {
    return parse(input.slug())
        .flatMap(readModels::findPublished)
        .map(FindPublishedPostOutput::new)
        .orElseThrow(PostNotFoundException::new);
  }

  private static Optional<Slug> parse(String slug) {
    try {
      return Optional.of(new Slug(slug));
    } catch (InvalidValueException e) {
      return Optional.empty();
    }
  }
}

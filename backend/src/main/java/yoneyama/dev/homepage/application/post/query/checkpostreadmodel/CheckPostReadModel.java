package yoneyama.dev.homepage.application.post.query.checkpostreadmodel;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import yoneyama.dev.homepage.application.post.query.PostReadModelFreshness;

@Service
@RequiredArgsConstructor
public class CheckPostReadModel {

  private final PostReadModelFreshness freshness;

  public CheckPostReadModelOutput execute(CheckPostReadModelInput input) {
    return new CheckPostReadModelOutput(freshness.check(input.minPosition()));
  }
}

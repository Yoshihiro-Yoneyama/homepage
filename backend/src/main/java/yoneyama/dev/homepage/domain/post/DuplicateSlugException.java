package yoneyama.dev.homepage.domain.post;

public class DuplicateSlugException extends IllegalStateException {

  public DuplicateSlugException(Slug slug) {
    super("slug %s はほかの記事が使っています".formatted(slug.value()));
  }
}

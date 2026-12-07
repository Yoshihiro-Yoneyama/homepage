package yoneyama.dev.homepage.application.post.query;

import java.time.Instant;
import java.util.Objects;
import yoneyama.dev.homepage.domain.InvalidValueException;
import yoneyama.dev.homepage.domain.post.Slug;

public record PublishedPostCursor(Instant firstPublishedAt, Slug slug) {

  public PublishedPostCursor {
    Objects.requireNonNull(firstPublishedAt, "firstPublishedAt");
    Objects.requireNonNull(slug, "slug");
  }

  public static PublishedPostCursor decode(String encoded) {
    CursorCodec.Decoded decoded = CursorCodec.decode(encoded);
    return new PublishedPostCursor(decoded.at(), parseSlug(decoded.tieBreaker()));
  }

  public static PublishedPostCursor after(PublishedPostSummary post) {
    return new PublishedPostCursor(post.firstPublishedAt(), new Slug(post.slug()));
  }

  public String encode() {
    return CursorCodec.encode(firstPublishedAt, slug.value());
  }

  private static Slug parseSlug(String value) {
    try {
      return new Slug(value);
    } catch (InvalidValueException e) {
      throw new InvalidValueException("cursor", "カーソルの形式が正しくありません");
    }
  }
}

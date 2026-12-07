package yoneyama.dev.homepage.application.post.query;

import java.time.Instant;
import java.util.Objects;
import yoneyama.dev.homepage.domain.Id;
import yoneyama.dev.homepage.domain.InvalidValueException;
import yoneyama.dev.homepage.domain.post.Post;

public record AdminPostCursor(Instant updatedAt, Id<Post> id) {

  public AdminPostCursor {
    Objects.requireNonNull(updatedAt, "updatedAt");
    Objects.requireNonNull(id, "id");
  }

  public static AdminPostCursor decode(String encoded) {
    CursorCodec.Decoded decoded = CursorCodec.decode(encoded);
    return new AdminPostCursor(decoded.at(), parseId(decoded.tieBreaker()));
  }

  public static AdminPostCursor after(AdminPostSummary post) {
    return new AdminPostCursor(post.updatedAt(), Id.of(post.id()));
  }

  public String encode() {
    return CursorCodec.encode(updatedAt, id.value().toString());
  }

  private static Id<Post> parseId(String value) {
    try {
      return Id.of(value);
    } catch (InvalidValueException e) {
      throw new InvalidValueException("cursor", "カーソルの形式が正しくありません");
    }
  }
}

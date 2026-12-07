package yoneyama.dev.homepage.application.post.query;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.format.DateTimeParseException;
import java.util.Base64;
import java.util.List;
import yoneyama.dev.homepage.domain.InvalidValueException;

final class CursorCodec {

  private static final String SEPARATOR = "~";

  private CursorCodec() {
  }

  static String encode(Instant at, String tieBreaker) {
    byte[] raw = (at + SEPARATOR + tieBreaker).getBytes(StandardCharsets.UTF_8);
    return Base64.getUrlEncoder().withoutPadding().encodeToString(raw);
  }

  static Decoded decode(String encoded) {
    try {
      String raw = new String(Base64.getUrlDecoder().decode(encoded), StandardCharsets.UTF_8);
      List<String> parts = List.of(raw.split(SEPARATOR, -1));
      if (parts.size() != 2) {
        throw invalid();
      }
      return new Decoded(Instant.parse(parts.get(0)), parts.get(1));
    } catch (IllegalArgumentException | DateTimeParseException e) {
      throw invalid();
    }
  }

  private static InvalidValueException invalid() {
    return new InvalidValueException("cursor", "カーソルの形式が正しくありません");
  }

  record Decoded(Instant at, String tieBreaker) {
  }
}

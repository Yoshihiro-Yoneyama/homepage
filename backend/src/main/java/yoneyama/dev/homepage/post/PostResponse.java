package yoneyama.dev.homepage.post;

import java.time.OffsetDateTime;

/** API が返す記事。jOOQ の Record をそのまま返さず、DB 構造と API の形を切り離す。 */
public record PostResponse(Long id, String title, String body, OffsetDateTime createdAt) {}

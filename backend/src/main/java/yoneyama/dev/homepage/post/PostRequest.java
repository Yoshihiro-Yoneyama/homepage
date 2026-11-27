package yoneyama.dev.homepage.post;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** 記事登録リクエスト。title の上限はテーブルの VARCHAR(100) に合わせる。 */
public record PostRequest(
    @NotBlank @Size(max = 100) String title,
    @NotBlank String body
) {}

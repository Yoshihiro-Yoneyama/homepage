package yoneyama.dev.homepage.application.post.query.listpublishedposts;

import org.jspecify.annotations.Nullable;

public record ListPublishedPostsInput(int page, @Nullable String tag) {
}

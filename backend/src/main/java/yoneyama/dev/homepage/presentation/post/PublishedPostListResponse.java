package yoneyama.dev.homepage.presentation.post;

import java.util.List;
import org.jspecify.annotations.Nullable;

public record PublishedPostListResponse(
    List<PublishedPostSummaryResponse> posts, @Nullable String nextCursor) {}

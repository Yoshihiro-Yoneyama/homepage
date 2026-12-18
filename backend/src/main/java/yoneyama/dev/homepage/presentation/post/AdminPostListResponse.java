package yoneyama.dev.homepage.presentation.post;

import java.util.List;
import org.jspecify.annotations.Nullable;

public record AdminPostListResponse(
    List<AdminPostSummaryResponse> posts,
    @Nullable String nextCursor,
    ReadModelResponse readModel) {}

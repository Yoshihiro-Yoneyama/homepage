package yoneyama.dev.homepage.presentation.post;

import java.util.List;

public record AdminPostListResponse(List<AdminPostSummaryResponse> posts, boolean hasNext, ReadModelResponse readModel) {
}

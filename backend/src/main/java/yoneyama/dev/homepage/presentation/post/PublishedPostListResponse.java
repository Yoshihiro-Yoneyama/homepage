package yoneyama.dev.homepage.presentation.post;

import java.util.List;

public record PublishedPostListResponse(List<PublishedPostSummaryResponse> posts, boolean hasNext) {
}

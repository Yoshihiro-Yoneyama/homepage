package yoneyama.dev.homepage.application.post.command.unpublishpost;

public record UnpublishPostOutput(String postId, int version, long position) {
}

package yoneyama.dev.homepage.application.post.command.deletepost;

public record DeletePostOutput(String postId, int version, long position) {
}

package yoneyama.dev.homepage.application.post.command;

public class PostNotFoundException extends RuntimeException {

  public PostNotFoundException() {
    super("記事が見つかりません");
  }
}

package yoneyama.dev.homepage.application.post;

public class PostNotFoundException extends RuntimeException {

  public PostNotFoundException() {
    super("記事が見つかりません");
  }
}

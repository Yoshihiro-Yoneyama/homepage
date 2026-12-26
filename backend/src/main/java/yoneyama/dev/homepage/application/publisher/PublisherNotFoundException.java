package yoneyama.dev.homepage.application.publisher;

public class PublisherNotFoundException extends RuntimeException {

  public PublisherNotFoundException() {
    super("運営者情報はまだ登録されていません");
  }
}

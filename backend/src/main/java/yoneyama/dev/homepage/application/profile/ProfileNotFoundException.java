package yoneyama.dev.homepage.application.profile;

public class ProfileNotFoundException extends RuntimeException {

  public ProfileNotFoundException() {
    super("プロフィールはまだ登録されていません");
  }
}

package yoneyama.dev.homepage.application.admin.query.findadmincredentials;

import java.util.Objects;

public record FindAdminCredentialsInput(String loginId) {

  public FindAdminCredentialsInput {
    Objects.requireNonNull(loginId, "loginId");
  }
}

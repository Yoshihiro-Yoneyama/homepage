package yoneyama.dev.homepage.application.admin.query.findadmincredentials;

import java.util.Objects;

public record FindAdminCredentialsOutput(String adminId, String passwordHash) {

  public FindAdminCredentialsOutput {
    Objects.requireNonNull(adminId, "adminId");
    Objects.requireNonNull(passwordHash, "passwordHash");
  }

  @Override
  public String toString() {
    return "FindAdminCredentialsOutput[adminId=%s, passwordHash=****]".formatted(adminId);
  }
}

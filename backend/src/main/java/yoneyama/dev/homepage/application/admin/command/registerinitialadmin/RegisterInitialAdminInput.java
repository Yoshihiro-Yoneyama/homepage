package yoneyama.dev.homepage.application.admin.command.registerinitialadmin;

import java.util.Objects;

public record RegisterInitialAdminInput(String loginId, String passwordHash) {

  public RegisterInitialAdminInput {
    Objects.requireNonNull(loginId, "loginId");
    Objects.requireNonNull(passwordHash, "passwordHash");
  }

  @Override
  public String toString() {
    return "RegisterInitialAdminInput[loginId=%s, passwordHash=****]".formatted(loginId);
  }
}

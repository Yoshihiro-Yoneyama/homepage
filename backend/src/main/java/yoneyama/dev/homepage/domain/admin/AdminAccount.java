package yoneyama.dev.homepage.domain.admin;

import java.util.Objects;
import yoneyama.dev.homepage.domain.Aggregate;
import yoneyama.dev.homepage.domain.Id;

public final class AdminAccount implements Aggregate {

  private final Id<AdminAccount> id;
  private final LoginId loginId;
  private final PasswordHash passwordHash;

  public AdminAccount(Id<AdminAccount> id, LoginId loginId, PasswordHash passwordHash) {
    this.id = Objects.requireNonNull(id, "id");
    this.loginId = Objects.requireNonNull(loginId, "loginId");
    this.passwordHash = Objects.requireNonNull(passwordHash, "passwordHash");
  }

  public Id<AdminAccount> id() {
    return id;
  }

  public LoginId loginId() {
    return loginId;
  }

  public PasswordHash passwordHash() {
    return passwordHash;
  }
}

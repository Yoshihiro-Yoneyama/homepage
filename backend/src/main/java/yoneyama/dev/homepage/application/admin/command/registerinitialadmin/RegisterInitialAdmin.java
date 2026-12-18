package yoneyama.dev.homepage.application.admin.command.registerinitialadmin;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import yoneyama.dev.homepage.domain.IdGenerator;
import yoneyama.dev.homepage.domain.admin.AdminAccount;
import yoneyama.dev.homepage.domain.admin.AdminAccountRepository;
import yoneyama.dev.homepage.domain.admin.LoginId;
import yoneyama.dev.homepage.domain.admin.PasswordHash;

@Service
@RequiredArgsConstructor
public class RegisterInitialAdmin {

  private final AdminAccountRepository repository;
  private final IdGenerator idGenerator;

  @Transactional
  public void execute(RegisterInitialAdminInput input) {
    if (repository.exists()) {
      return;
    }
    repository.addIfLoginIdIsUnused(
        new AdminAccount(
            idGenerator.generate(),
            new LoginId(input.loginId()),
            new PasswordHash(input.passwordHash())));
  }
}

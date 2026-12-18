package yoneyama.dev.homepage.application.admin.query.findadmincredentials;

import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import yoneyama.dev.homepage.domain.admin.AdminAccountRepository;
import yoneyama.dev.homepage.domain.admin.LoginId;

@Service
@RequiredArgsConstructor
public class FindAdminCredentials {

  private final AdminAccountRepository repository;

  @Transactional(readOnly = true)
  public Optional<FindAdminCredentialsOutput> execute(FindAdminCredentialsInput input) {
    return parse(input.loginId())
        .flatMap(repository::findByLoginId)
        .map(account ->
            new FindAdminCredentialsOutput(
                account.id().value().toString(), account.passwordHash().value()));
  }

  private static Optional<LoginId> parse(String loginId) {
    try {
      return Optional.of(new LoginId(loginId));
    } catch (IllegalArgumentException e) {
      return Optional.empty();
    }
  }
}

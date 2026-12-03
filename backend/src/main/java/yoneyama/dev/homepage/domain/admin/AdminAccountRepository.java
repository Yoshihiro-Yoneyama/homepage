package yoneyama.dev.homepage.domain.admin;

import java.util.Optional;

public interface AdminAccountRepository {

  Optional<AdminAccount> findByLoginId(LoginId loginId);

  boolean exists();

  void addIfLoginIdIsUnused(AdminAccount account);
}

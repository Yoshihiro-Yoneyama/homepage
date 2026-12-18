package yoneyama.dev.homepage.infrastructure.admin;

import static yoneyama.dev.homepage.jooq.homepage_auth.Tables.ADMIN_ACCOUNTS;

import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.jooq.DSLContext;
import org.springframework.stereotype.Repository;
import yoneyama.dev.homepage.domain.Id;
import yoneyama.dev.homepage.domain.admin.AdminAccount;
import yoneyama.dev.homepage.domain.admin.AdminAccountRepository;
import yoneyama.dev.homepage.domain.admin.LoginId;
import yoneyama.dev.homepage.domain.admin.PasswordHash;

@Repository
@RequiredArgsConstructor
public class JooqAdminAccountRepository implements AdminAccountRepository {

  private final DSLContext dsl;

  @Override
  public Optional<AdminAccount> findByLoginId(LoginId loginId) {
    return dsl.selectFrom(ADMIN_ACCOUNTS)
        .where(ADMIN_ACCOUNTS.LOGIN_ID.eq(loginId.value()))
        .fetchOptional(row ->
            new AdminAccount(
                new Id<>(row.getId()),
                new LoginId(row.getLoginId()),
                new PasswordHash(row.getPasswordHash())));
  }

  @Override
  public boolean exists() {
    return dsl.fetchExists(ADMIN_ACCOUNTS);
  }

  @Override
  public void addIfLoginIdIsUnused(AdminAccount account) {
    dsl.insertInto(ADMIN_ACCOUNTS)
        .set(ADMIN_ACCOUNTS.ID, account.id().value())
        .set(ADMIN_ACCOUNTS.LOGIN_ID, account.loginId().value())
        .set(ADMIN_ACCOUNTS.PASSWORD_HASH, account.passwordHash().value())
        .onConflict(ADMIN_ACCOUNTS.LOGIN_ID)
        .doNothing()
        .execute();
  }
}

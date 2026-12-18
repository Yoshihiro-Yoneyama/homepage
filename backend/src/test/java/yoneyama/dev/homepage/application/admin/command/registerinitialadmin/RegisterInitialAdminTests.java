package yoneyama.dev.homepage.application.admin.command.registerinitialadmin;

import static org.assertj.core.api.Assertions.assertThat;
import static yoneyama.dev.homepage.jooq.homepage_auth.Tables.ADMIN_ACCOUNTS;

import org.jooq.DSLContext;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.transaction.annotation.Transactional;
import yoneyama.dev.homepage.TestcontainersConfiguration;

@SpringBootTest
@Import(TestcontainersConfiguration.class)
@Transactional
class RegisterInitialAdminTests {

  private static final String HASH = "{bcrypt}$2a$10$" + "a".repeat(53);

  @Autowired RegisterInitialAdmin registerInitialAdmin;

  @Autowired DSLContext dsl;

  @Test
  void 管理者がいなければ作り何度呼んでも1人のまま() {
    dsl.deleteFrom(ADMIN_ACCOUNTS).execute();

    registerInitialAdmin.execute(new RegisterInitialAdminInput("first-admin", HASH));
    registerInitialAdmin.execute(new RegisterInitialAdminInput("first-admin", HASH));
    registerInitialAdmin.execute(new RegisterInitialAdminInput("another-admin", HASH));

    assertThat(
            dsl.select(ADMIN_ACCOUNTS.LOGIN_ID).from(ADMIN_ACCOUNTS).fetch(ADMIN_ACCOUNTS.LOGIN_ID))
        .containsExactly("first-admin");
  }
}

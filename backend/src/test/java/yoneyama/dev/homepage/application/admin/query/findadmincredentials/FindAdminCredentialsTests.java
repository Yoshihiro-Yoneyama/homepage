package yoneyama.dev.homepage.application.admin.query.findadmincredentials;

import static org.assertj.core.api.Assertions.assertThat;
import static yoneyama.dev.homepage.jooq.homepage_auth.Tables.ADMIN_ACCOUNTS;

import java.util.UUID;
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
class FindAdminCredentialsTests {

  private static final String HASH = "{bcrypt}$2a$10$" + "a".repeat(53);

  @Autowired FindAdminCredentials findAdminCredentials;

  @Autowired DSLContext dsl;

  @Test
  void ログインIDから管理者のIDとハッシュを引く() {
    UUID id = UUID.randomUUID();
    dsl.insertInto(ADMIN_ACCOUNTS)
        .set(ADMIN_ACCOUNTS.ID, id)
        .set(ADMIN_ACCOUNTS.LOGIN_ID, "lookup-admin")
        .set(ADMIN_ACCOUNTS.PASSWORD_HASH, HASH)
        .execute();

    assertThat(findAdminCredentials.execute(new FindAdminCredentialsInput("lookup-admin")))
        .hasValue(new FindAdminCredentialsOutput(id.toString(), HASH));
  }

  @Test
  void 存在しないログインIDは見つからない() {
    assertThat(findAdminCredentials.execute(new FindAdminCredentialsInput("nobody"))).isEmpty();
  }

  @Test
  void 形式が正しくないログインIDは見つからない扱いにする() {
    assertThat(findAdminCredentials.execute(new FindAdminCredentialsInput(" "))).isEmpty();
    assertThat(findAdminCredentials.execute(new FindAdminCredentialsInput("a".repeat(101))))
        .isEmpty();
  }
}

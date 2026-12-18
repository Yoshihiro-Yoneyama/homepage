package yoneyama.dev.homepage.infrastructure.admin;

import java.util.Optional;
import java.util.regex.Pattern;
import org.jspecify.annotations.Nullable;
import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties("homepage.initial-admin")
public record InitialAdminProperties(@Nullable String loginId, @Nullable String passwordHash) {

  private static final Pattern BCRYPT_HASH =
      Pattern.compile("\\{bcrypt}\\$2[aby]\\$\\d{2}\\$[./A-Za-z0-9]{53}");

  public InitialAdminProperties {
    loginId = blankToNull(loginId);
    passwordHash = blankToNull(passwordHash);
    if ((loginId == null) != (passwordHash == null)) {
      throw new IllegalArgumentException("ADMIN_LOGIN_ID と ADMIN_PASSWORD_HASH は両方を指定するか、両方を省きます");
    }
    if (passwordHash != null && !BCRYPT_HASH.matcher(passwordHash).matches()) {
      throw new IllegalArgumentException("ADMIN_PASSWORD_HASH は {bcrypt} で始まる bcrypt のハッシュにします");
    }
  }

  public Optional<Credentials> credentials() {
    return loginId == null || passwordHash == null
        ? Optional.empty()
        : Optional.of(new Credentials(loginId, passwordHash));
  }

  public record Credentials(String loginId, String passwordHash) {

    @Override
    public String toString() {
      return "Credentials[loginId=%s, passwordHash=****]".formatted(loginId);
    }
  }

  @Override
  public String toString() {
    return "InitialAdminProperties[loginId=%s, passwordHash=****]".formatted(loginId);
  }

  private static @Nullable String blankToNull(@Nullable String value) {
    return value == null || value.isBlank() ? null : value;
  }
}

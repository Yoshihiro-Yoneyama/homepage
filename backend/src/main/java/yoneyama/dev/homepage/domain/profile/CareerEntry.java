package yoneyama.dev.homepage.domain.profile;

import java.time.YearMonth;
import java.util.Objects;
import java.util.Optional;
import yoneyama.dev.homepage.domain.InvalidValueException;

public record CareerEntry(
    YearMonth start,
    Optional<YearMonth> end,
    String organization,
    String role,
    String description) {

  private static final int ORGANIZATION_MAX_LENGTH = 100;
  private static final int ROLE_MAX_LENGTH = 100;
  private static final int DESCRIPTION_MAX_LENGTH = 1_000;

  public CareerEntry {
    Objects.requireNonNull(start, "start");
    Objects.requireNonNull(end, "end");
    Objects.requireNonNull(organization, "organization");
    Objects.requireNonNull(role, "role");
    Objects.requireNonNull(description, "description");
    organization = organization.strip();
    role = role.strip();
    if (end.filter(month -> month.isBefore(start)).isPresent()) {
      throw new InvalidValueException("career", "経歴の終わりは始まりより前にできません");
    }
    if (organization.isEmpty()
        || organization.codePointCount(0, organization.length()) > ORGANIZATION_MAX_LENGTH) {
      throw new InvalidValueException("career", "経歴の組織は 1〜100 文字にします");
    }
    if (role.codePointCount(0, role.length()) > ROLE_MAX_LENGTH) {
      throw new InvalidValueException("career", "経歴の役割は 100 文字までにします");
    }
    if (description.codePointCount(0, description.length()) > DESCRIPTION_MAX_LENGTH) {
      throw new InvalidValueException("career", "経歴の説明は 1000 文字までにします");
    }
  }
}

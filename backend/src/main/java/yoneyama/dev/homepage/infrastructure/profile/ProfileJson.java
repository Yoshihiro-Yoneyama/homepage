package yoneyama.dev.homepage.infrastructure.profile;

import java.time.YearMonth;
import java.util.List;
import java.util.Optional;
import org.jooq.JSONB;
import org.jspecify.annotations.Nullable;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.DeserializationFeature;
import tools.jackson.databind.json.JsonMapper;
import yoneyama.dev.homepage.domain.profile.Career;
import yoneyama.dev.homepage.domain.profile.CareerEntry;
import yoneyama.dev.homepage.domain.profile.ProfileLink;
import yoneyama.dev.homepage.domain.profile.ProfileLinks;

class ProfileJson {

  private final JsonMapper mapper =
      JsonMapper.builder()
          .enable(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES)
          .enable(DeserializationFeature.FAIL_ON_MISSING_CREATOR_PROPERTIES)
          .build();

  record LinkPayload(String label, String url) {}

  record CareerEntryPayload(
      String start, @Nullable String end, String organization, String role, String description) {}

  JSONB toJson(ProfileLinks links) {
    return write(
        links.values().stream()
            .map(link -> new LinkPayload(link.label(), link.url().toString()))
            .toList());
  }

  JSONB toJson(Career career) {
    return write(
        career.entries().stream()
            .map(entry ->
                new CareerEntryPayload(
                    entry.start().toString(),
                    entry.end().map(YearMonth::toString).orElse(null),
                    entry.organization(),
                    entry.role(),
                    entry.description()))
            .toList());
  }

  ProfileLinks toLinks(JSONB json) {
    List<LinkPayload> payloads =
        mapper.readValue(json.data(), new TypeReference<List<LinkPayload>>() {});
    return new ProfileLinks(
        payloads.stream().map(payload -> ProfileLink.of(payload.label(), payload.url())).toList());
  }

  Career toCareer(JSONB json) {
    List<CareerEntryPayload> payloads =
        mapper.readValue(json.data(), new TypeReference<List<CareerEntryPayload>>() {});
    return new Career(
        payloads.stream()
            .map(payload ->
                new CareerEntry(
                    YearMonth.parse(payload.start()),
                    Optional.ofNullable(payload.end()).map(YearMonth::parse),
                    payload.organization(),
                    payload.role(),
                    payload.description()))
            .toList());
  }

  private JSONB write(Object payload) {
    return JSONB.valueOf(mapper.writeValueAsString(payload));
  }
}

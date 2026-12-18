package yoneyama.dev.homepage.presentation.http;

import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.jspecify.annotations.Nullable;
import org.springframework.http.HttpHeaders;
import yoneyama.dev.homepage.presentation.error.ApiError;
import yoneyama.dev.homepage.presentation.error.ApiException;
import yoneyama.dev.homepage.presentation.error.InvalidField;

public final class EntityTags {

  private static final Pattern STRONG_VERSION_TAG = Pattern.compile("\"([1-9][0-9]{0,8})\"");
  private static final String ANY = "*";
  private static final int NOT_YET_CREATED = 0;

  private EntityTags() {}

  public static String of(int version) {
    return "\"" + version + "\"";
  }

  public static int requireVersion(@Nullable String ifMatch) {
    if (ifMatch == null || ifMatch.isBlank()) {
      throw new ApiException(ApiError.PRECONDITION_REQUIRED);
    }
    Matcher matcher = STRONG_VERSION_TAG.matcher(ifMatch.strip());
    if (!matcher.matches()) {
      throw invalid(HttpHeaders.IF_MATCH);
    }
    return Integer.parseInt(matcher.group(1));
  }

  public static int requireVersionOrAbsence(
      @Nullable String ifMatch, @Nullable String ifNoneMatch) {
    if (ifNoneMatch == null) {
      return requireVersion(ifMatch);
    }
    if (ifMatch != null || !ANY.equals(ifNoneMatch.strip())) {
      throw invalid(HttpHeaders.IF_NONE_MATCH);
    }
    return NOT_YET_CREATED;
  }

  private static ApiException invalid(String header) {
    return new ApiException(
        ApiError.VALIDATION_FAILED, List.of(new InvalidField(header, InvalidField.INVALID)));
  }
}

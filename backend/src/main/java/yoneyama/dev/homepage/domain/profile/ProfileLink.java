package yoneyama.dev.homepage.domain.profile;

import java.net.URI;
import java.net.URISyntaxException;
import java.util.Objects;
import yoneyama.dev.homepage.domain.InvalidValueException;

public record ProfileLink(String label, URI url) {

  private static final int LABEL_MAX_LENGTH = 30;
  private static final int URL_MAX_LENGTH = 2_000;

  public ProfileLink {
    Objects.requireNonNull(label, "label");
    Objects.requireNonNull(url, "url");
    label = label.strip();
    if (label.isEmpty() || label.codePointCount(0, label.length()) > LABEL_MAX_LENGTH) {
      throw new InvalidValueException("links", "リンクの表示名は 1〜30 文字にします");
    }
    if (!isSafeHttpsUrl(url)) {
      throw new InvalidValueException("links", "リンクの URL は https:// で始まる 2000 文字までの URL にします");
    }
  }

  public static ProfileLink of(String label, String url) {
    try {
      return new ProfileLink(label, new URI(Objects.requireNonNull(url, "url").strip()));
    } catch (URISyntaxException e) {
      throw new InvalidValueException("links", "リンクの URL の形式が正しくありません");
    }
  }

  private static boolean isSafeHttpsUrl(URI url) {
    return "https".equals(url.getScheme())
        && url.getHost() != null
        && url.getRawUserInfo() == null
        && url.toString().length() <= URL_MAX_LENGTH;
  }
}

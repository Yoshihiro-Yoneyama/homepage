package yoneyama.dev.homepage.domain.image;

import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.Objects;
import java.util.regex.Pattern;

public record ImageName(String hash, ImageFormat format) {

  private static final Pattern SHA_256_HEX = Pattern.compile("[0-9a-f]{64}");

  public ImageName {
    Objects.requireNonNull(hash, "hash");
    Objects.requireNonNull(format, "format");
    if (!SHA_256_HEX.matcher(hash).matches()) {
      throw new IllegalArgumentException("画像の名前は SHA-256 の 16 進数 64 文字にします");
    }
  }

  public static ImageName of(byte[] content, ImageFormat format) {
    try {
      byte[] digest = MessageDigest.getInstance("SHA-256").digest(content);
      return new ImageName(HexFormat.of().formatHex(digest), format);
    } catch (NoSuchAlgorithmException e) {
      throw new IllegalStateException("SHA-256 は Java の実装に必ず含まれます", e);
    }
  }

  public String fileName() {
    return hash + "." + format.extension();
  }
}

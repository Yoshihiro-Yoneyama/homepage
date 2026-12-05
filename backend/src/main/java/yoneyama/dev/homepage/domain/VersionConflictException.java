package yoneyama.dev.homepage.domain;

public class VersionConflictException extends IllegalStateException {

  public VersionConflictException(Id<?> id, int expectedVersion, int actualVersion) {
    super("集約 %s のバージョンが一致しません。期待 %d、実際 %d".formatted(id.value(), expectedVersion, actualVersion));
  }

  public VersionConflictException(String aggregateName, int expectedVersion, int actualVersion) {
    super("%s のバージョンが一致しません。期待 %d、実際 %d".formatted(aggregateName, expectedVersion, actualVersion));
  }
}

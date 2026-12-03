package yoneyama.dev.homepage.domain;

public class InvalidValueException extends IllegalArgumentException {

  private final String valueName;

  public InvalidValueException(String valueName, String message) {
    super(message);
    this.valueName = valueName;
  }

  public String valueName() {
    return valueName;
  }
}

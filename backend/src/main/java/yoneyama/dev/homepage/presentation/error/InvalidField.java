package yoneyama.dev.homepage.presentation.error;

public record InvalidField(String field, String code) {

  public static final String REQUIRED = "REQUIRED";
  public static final String INVALID = "INVALID";
}

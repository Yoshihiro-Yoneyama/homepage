package yoneyama.dev.homepage.application.error;

public enum UseCaseFailureKind {
  VALUE_INVALID,
  POST_NOT_FOUND,
  POST_SLUG_DUPLICATED,
  POST_SLUG_LOCKED,
  POST_NOT_PUBLISHED,
  POST_DELETED,
  VERSION_CONFLICT
}

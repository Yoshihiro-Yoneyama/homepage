import { problemOf } from "./problem";

export function commandErrorMessage(error: unknown): string {
  switch (problemOf(error)?.code) {
    case "AUTHENTICATION_REQUIRED":
      return "ログインが切れました。ログインし直してから、もう一度保存してください。";
    case "CSRF_TOKEN_INVALID":
      return "画面を読み込み直してから、もう一度試してください。";
    case "VERSION_CONFLICT":
      return "ほかの画面で変更されました。読み込み直してから、もう一度保存してください。";
    case "VALIDATION_FAILED":
    case "MALFORMED_REQUEST":
      return "入力を確かめてください。";
    default:
      return "保存できませんでした。時間をおいて、もう一度試してください。";
  }
}

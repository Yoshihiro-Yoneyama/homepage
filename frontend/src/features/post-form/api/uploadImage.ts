import { apiClient, type components, problemOf } from "@/shared/api";

export type UploadedImage = components["schemas"]["UploadImageResponse"];

export const IMAGE_TYPES = ["image/jpeg", "image/png"] as const;
const MAX_BYTES = 10 * 1024 * 1024;

export class ImageUploadError extends Error {}

export async function uploadImage(file: File): Promise<UploadedImage> {
  if (!(IMAGE_TYPES as readonly string[]).includes(file.type)) {
    throw new ImageUploadError("JPEG か PNG の画像を選んでください。");
  }
  if (file.size > MAX_BYTES) {
    throw new ImageUploadError("画像は 10MB までにしてください。");
  }
  const { data, error } = await apiClient.POST("/api/admin/images", {
    // openapi-typescript types a binary multipart field as string, so the File is passed through the serializer.
    body: { file: "" },
    bodySerializer: () => {
      const form = new FormData();
      form.append("file", file);
      return form;
    },
  });
  if (data !== undefined) {
    return data;
  }
  throw new ImageUploadError(uploadErrorMessage(error));
}

function uploadErrorMessage(error: unknown): string {
  switch (problemOf(error)?.code) {
    case "IMAGE_FORMAT_UNSUPPORTED":
      return "JPEG か PNG の画像を選んでください。";
    case "IMAGE_UNREADABLE":
      return "画像を読み込めませんでした。別の画像を試してください。";
    case "IMAGE_TOO_LARGE":
    case "UPLOAD_TOO_LARGE":
      return "画像が大きすぎます。10MB まで、4000 万画素までにしてください。";
    case "AUTHENTICATION_REQUIRED":
      return "ログインが切れました。ログインし直してから、もう一度試してください。";
    default:
      return "画像を保存できませんでした。時間をおいて、もう一度試してください。";
  }
}

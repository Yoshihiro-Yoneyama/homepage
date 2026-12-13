import * as v from "valibot";
import { commandErrorMessage, type components, entityTag, hasProblemCode, problemOf } from "@/shared/api";
import { codePointLength } from "@/shared/lib";

type Profile = components["schemas"]["ProfileResponse"];
export type SaveProfileRequest = components["schemas"]["SaveProfileRequest"];

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;

function maxLength(max: number, message: string) {
  return v.check((value: string) => codePointLength(value) <= max, message);
}

const required = (message: string) => v.check((value: string) => value !== "", message);

function isSafeHttpsUrl(value: string): boolean {
  if (!URL.canParse(value)) {
    return false;
  }
  const url = new URL(value);
  return url.protocol === "https:" && url.hostname !== "" && url.username === "" && url.password === "";
}

const linkSchema = v.object({
  label: v.pipe(v.string(), maxLength(30, "表示名は 30 文字までにします"), required("表示名を入力してください")),
  url: v.pipe(
    v.string(),
    v.check((value) => value.length <= 2000 && isSafeHttpsUrl(value), "https:// で始まる URL を入力してください"),
  ),
});

const careerSchema = v.pipe(
  v.object({
    start: v.pipe(v.string(), v.regex(MONTH, "始まりの年月を入力してください")),
    end: v.pipe(
      v.string(),
      v.check((value) => value === "" || MONTH.test(value), "終わりの年月を確かめてください"),
    ),
    organization: v.pipe(v.string(), maxLength(100, "組織は 100 文字までにします"), required("組織を入力してください")),
    role: v.pipe(v.string(), maxLength(100, "役割は 100 文字までにします")),
    description: v.pipe(v.string(), maxLength(1000, "説明は 1000 文字までにします")),
  }),
  v.forward(
    v.partialCheck(
      [["start"], ["end"]],
      (entry) => entry.end === "" || entry.end >= entry.start,
      "終わりは始まりより前にできません",
    ),
    ["end"],
  ),
);

export const profileFormSchema = v.object({
  name: v.pipe(v.string(), maxLength(50, "名前は 50 文字までにします"), required("名前を入力してください")),
  bio: v.pipe(v.string(), maxLength(5000, "自己紹介は 5000 文字までにします")),
  links: v.pipe(v.array(linkSchema), v.maxLength(10, "リンクは 10 個までにします")),
  career: v.pipe(v.array(careerSchema), v.maxLength(30, "経歴は 30 件までにします")),
});

export type ProfileFormValues = v.InferOutput<typeof profileFormSchema>;

export const EMPTY_PROFILE: ProfileFormValues = { name: "", bio: "", links: [], career: [] };

export function toProfileFormValues(profile: Profile): ProfileFormValues {
  return {
    name: profile.name,
    bio: profile.bio,
    links: profile.links.map((link) => ({ label: link.label, url: link.url })),
    career: profile.career.map((entry) => ({ ...entry, end: entry.end ?? "" })),
  };
}

export function toSaveProfileRequest(values: ProfileFormValues): SaveProfileRequest {
  return {
    name: values.name,
    bio: values.bio,
    links: values.links,
    career: values.career.map((entry) => ({ ...entry, end: entry.end === "" ? null : entry.end })),
  };
}

export type SaveHeader = { readonly "If-None-Match": "*" } | { readonly "If-Match": string };

export function saveHeaderOf(version: number | undefined): SaveHeader {
  return version === undefined ? { "If-None-Match": "*" } : { "If-Match": entityTag(version) };
}

type Section = keyof ProfileFormValues;

const SECTIONS: ReadonlySet<string> = new Set<Section>(["name", "bio", "links", "career"]);

export type SaveFailure = {
  readonly message: string;
  readonly conflict: boolean;
  readonly invalidSections: readonly string[];
};

export function saveFailureOf(error: unknown): SaveFailure {
  return {
    message: commandErrorMessage(error),
    conflict: hasProblemCode(error, "VERSION_CONFLICT"),
    invalidSections: invalidSectionsOf(error),
  };
}

export function sectionErrorOf(failure: SaveFailure | undefined, section: Section): string | undefined {
  return failure?.invalidSections.includes(section) ? "この項目を確かめてください" : undefined;
}

function invalidSectionsOf(error: unknown): string[] {
  const problem = problemOf(error);
  return problem?.code === "VALIDATION_FAILED"
    ? (problem.errors ?? [])
        .map((invalid) => invalid.field.split(/[.[]/)[0] ?? "")
        .filter((field) => SECTIONS.has(field))
    : [];
}

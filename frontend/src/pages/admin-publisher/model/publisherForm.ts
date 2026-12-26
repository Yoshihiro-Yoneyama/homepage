import * as v from "valibot";
import type { components } from "@/shared/api";
import { codePointLength } from "@/shared/lib";

type Publisher = components["schemas"]["PublisherResponse"];
export type SavePublisherRequest = components["schemas"]["SavePublisherRequest"];

const INTERNATIONAL_PHONE = /^\+[1-9][0-9 ]{5,23}[0-9]$/;
const EMAIL = /^[A-Za-z0-9._+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$/;
const FRENCH_VAT_NUMBER = /^FR[0-9A-Z]{2}[0-9]{9}$/;

function withoutSpaces(value: string): string {
  return value.replace(/\s/g, "");
}

export function isSiren(value: string): boolean {
  const digits = withoutSpaces(value);
  if (!/^[0-9]{9}$/.test(digits)) {
    return false;
  }
  const sum = Array.from(digits, Number)
    .map((digit, index) => (index % 2 === 0 ? digit : digit * 2))
    .reduce((total, weighted) => total + (weighted > 9 ? weighted - 9 : weighted), 0);
  return sum % 10 === 0;
}

function vatNumberOf(value: string): string {
  return withoutSpaces(value).toUpperCase();
}

function text(max: number, label: string) {
  return v.pipe(
    v.string(),
    v.check((value) => codePointLength(value.trim()) <= max, `${label}は ${max} 文字までにします`),
    v.check((value) => value.trim() !== "", `${label}を入力してください`),
  );
}

export const publisherFormSchema = v.pipe(
  v.object({
    name: text(100, "氏名"),
    address: text(300, "住所"),
    phone: v.pipe(
      v.string(),
      v.check((value) => INTERNATIONAL_PHONE.test(value.trim()), "+33 のように、国番号から数字で入力してください"),
    ),
    email: v.pipe(
      v.string(),
      v.check((value) => value.trim().length <= 254 && EMAIL.test(value.trim()), "メールアドレスを確かめてください"),
    ),
    siren: v.pipe(v.string(), v.check(isSiren, "9 桁の SIREN を確かめてください")),
    vatNumber: v.pipe(
      v.string(),
      v.check(
        (value) => value.trim() === "" || FRENCH_VAT_NUMBER.test(vatNumberOf(value)),
        "FR で始まる TVA 番号を確かめてください",
      ),
    ),
  }),
  v.forward(
    v.partialCheck(
      [["siren"], ["vatNumber"]],
      ({ siren, vatNumber }) =>
        vatNumber.trim() === "" || !isSiren(siren) || vatNumberOf(vatNumber).endsWith(withoutSpaces(siren)),
      "終わりの 9 桁を SIREN と同じにしてください",
    ),
    ["vatNumber"],
  ),
);

export type PublisherFormValues = v.InferOutput<typeof publisherFormSchema>;

export const EMPTY_PUBLISHER: PublisherFormValues = {
  name: "",
  address: "",
  phone: "",
  email: "",
  siren: "",
  vatNumber: "",
};

export const PUBLISHER_FIELDS = ["name", "address", "phone", "email", "siren", "vatNumber"] as const;

export type PublisherField = (typeof PUBLISHER_FIELDS)[number];

export function toPublisherFormValues(publisher: Publisher): PublisherFormValues {
  return {
    name: publisher.name,
    address: publisher.address,
    phone: publisher.phone,
    email: publisher.email,
    siren: publisher.siren,
    vatNumber: publisher.vatNumber ?? "",
  };
}

export function toSavePublisherRequest(values: PublisherFormValues): SavePublisherRequest {
  return { ...values, vatNumber: values.vatNumber.trim() === "" ? null : values.vatNumber };
}

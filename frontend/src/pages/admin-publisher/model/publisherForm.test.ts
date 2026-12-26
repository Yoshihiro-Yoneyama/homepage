import * as v from "valibot";
import { expect, test } from "vitest";
import { isSiren, type PublisherFormValues, publisherFormSchema, toSavePublisherRequest } from "./publisherForm";

const valid: PublisherFormValues = {
  name: "練習 太郎",
  address: "練習用の住所",
  phone: "+33 1 99 00 00 00",
  email: "contact@example.com",
  siren: "123 456 782",
  vatNumber: "",
};

function messagesOf(values: PublisherFormValues) {
  const result = v.safeParse(publisherFormSchema, values);
  return result.issues?.map((issue) => [v.getDotPath(issue), issue.message]) ?? [];
}

test("TVA 番号は空でも、SIREN と同じ事業者のものでも保存できる", () => {
  expect(messagesOf(valid)).toEqual([]);
  expect(messagesOf({ ...valid, vatNumber: "fr 00 123456782" })).toEqual([]);
});

test("TVA 番号の終わりの 9 桁が SIREN と違えば知らせる", () => {
  expect(messagesOf({ ...valid, vatNumber: "FR00987654321" })).toEqual([
    ["vatNumber", "終わりの 9 桁を SIREN と同じにしてください"],
  ]);
});

test("空白だけの氏名と住所は受け付けない", () => {
  expect(messagesOf({ ...valid, name: "  ", address: "\n" })).toEqual([
    ["name", "氏名を入力してください"],
    ["address", "住所を入力してください"],
  ]);
});

test.each(["01 99 00 00 00", "+33", "tel:+33199000000"])("国番号で始まらない電話番号 %s は受け付けない", (phone) => {
  expect(messagesOf({ ...valid, phone })).toEqual([["phone", "+33 のように、国番号から数字で入力してください"]]);
});

test("SIREN は、9 桁で検査用の数字が合うものだけを受け付ける", () => {
  expect(isSiren("123 456 782")).toBe(true);
  expect(isSiren("123456789")).toBe(false);
  expect(isSiren("12345678200010")).toBe(false);
});

test("空の TVA 番号は null で送る", () => {
  expect(toSavePublisherRequest(valid).vatNumber).toBeNull();
  expect(toSavePublisherRequest({ ...valid, vatNumber: "FR00123456782" }).vatNumber).toBe("FR00123456782");
});

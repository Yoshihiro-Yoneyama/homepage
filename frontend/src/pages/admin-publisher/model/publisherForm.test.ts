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
  expect(messagesOf({ ...valid, vatNumber: "fr 11 123456782" })).toEqual([]);
});

test.each(["FR00123456782", "FRZZ123456782"])("検査用の 2 桁が合わない TVA 番号 %s は受け付けない", (vatNumber) => {
  expect(messagesOf({ ...valid, vatNumber })).toEqual([["vatNumber", "TVA 番号の FR のあとの 2 桁を確かめてください"]]);
});

test("TVA 番号の終わりの 9 桁が SIREN と違えば知らせる", () => {
  expect(messagesOf({ ...valid, vatNumber: "FR05987654321" })).toEqual([
    ["vatNumber", "終わりの 9 桁を SIREN と同じにしてください"],
  ]);
});

test("空白だけの氏名は受け付けない", () => {
  expect(messagesOf({ ...valid, name: "  " })).toEqual([["name", "氏名を入力してください"]]);
});

test("住所は空でも保存でき、入れるなら 300 文字までにする", () => {
  expect(messagesOf({ ...valid, address: "" })).toEqual([]);
  expect(messagesOf({ ...valid, address: "あ".repeat(300) })).toEqual([]);
  expect(messagesOf({ ...valid, address: "あ".repeat(301) })).toEqual([["address", "住所は 300 文字までにします"]]);
});

test.each([
  "01 99 00 00 00",
  "+33",
  "tel:+33199000000",
  "+1234567",
  "+1234567890123456",
  "+33 1 2 3 4 5 6 7 8 9 0 1 2 3",
])("国番号で始まる 8〜15 桁、26 文字までの形でない電話番号 %s は受け付けない", (phone) => {
  expect(messagesOf({ ...valid, phone })).toEqual([
    ["phone", "+33 のように国番号から、8〜15 桁の数字で入力してください"],
  ]);
});

test.each(["+500 12345", "+123456789012345", "+33 1 2 3 4 5 6 7 8 9 0123"])("電話番号 %s は受け付ける", (phone) => {
  expect(messagesOf({ ...valid, phone })).toEqual([]);
});

test("サーバーが消さない全角空白は、SIREN から消さない", () => {
  expect(isSiren("123\u3000456\u3000782")).toBe(false);
});

test("SIREN は、9 桁で検査用の数字が合うものだけを受け付ける", () => {
  expect(isSiren("123 456 782")).toBe(true);
  expect(isSiren("123456789")).toBe(false);
  expect(isSiren("12345678200010")).toBe(false);
});

test("空か空白だけの住所は null で送る", () => {
  expect(toSavePublisherRequest({ ...valid, address: "" }).address).toBeNull();
  expect(toSavePublisherRequest({ ...valid, address: " \n" }).address).toBeNull();
  expect(toSavePublisherRequest(valid).address).toBe("練習用の住所");
});

test("空の TVA 番号は null で送る", () => {
  expect(toSavePublisherRequest(valid).vatNumber).toBeNull();
  expect(toSavePublisherRequest({ ...valid, vatNumber: "FR11123456782" }).vatNumber).toBe("FR11123456782");
});

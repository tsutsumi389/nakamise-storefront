import assert from "node:assert/strict";
import { test } from "node:test";
import { create } from "@bufbuild/protobuf";
import { CartLineSchema } from "@nakamise/contracts/order/v1/order_service";
import { checkAddress, prefectures, readAddress, readLines, writeLines } from "./checkout.ts";

function form(change: Record<string, string> = {}) {
  const f = new FormData();
  const ok = { recipientName: " 見本 花子 ", postalCode: "１１１－００３２", prefecture: "東京都", addressLine1: "台東区浅草1-1", addressLine2: "", phoneNumber: "03-1234-5678" };
  for (const [k, v] of Object.entries({ ...ok, ...change })) f.set(k, v);
  return f;
}

test("全角やハイフンの入力をそろえる", () => {
  const a = readAddress(form());
  assert.deepEqual([a.recipientName, a.postalCode, a.phoneNumber], ["見本 花子", "1110032", "0312345678"]);
  assert.deepEqual(checkAddress(a), {});
});

test("直す欄を示す", () => {
  const e = checkAddress(readAddress(form({ recipientName: "", postalCode: "111", prefecture: "", addressLine1: " ", phoneNumber: "1234" })));
  assert.deepEqual(Object.keys(e).sort(), ["addressLine1", "phoneNumber", "postalCode", "prefecture", "recipientName"]);
});

test("都道府県は47", () => assert.equal(new Set(prefectures).size, 47));

test("何も選んでいない商品は、答えを空にして送る", () => {
  const line = create(CartLineSchema, { skuId: "a", quantity: 2n });
  assert.deepEqual(readLines(writeLines([line])), [{ skuId: "a", quantity: 2n, customizations: [] }]);
});

test("壊れた明細は空にする", () => {
  const answers = [{ option: "名入れ", value: "太郎" }];
  const line = create(CartLineSchema, { skuId: "a", quantity: 2n, customizations: [{ quantity: 1n, answers }, { quantity: 1n }] });
  assert.deepEqual(readLines(writeLines([line])), [{ skuId: "a", quantity: 2n, customizations: [{ quantity: 1n, answers }, { quantity: 1n, answers: [] }] }]);
  assert.deepEqual(readLines("x"), []);
  assert.deepEqual(readLines('[{"skuId":"a","parts":[{"quantity":"x"}]}]'), []);
  assert.deepEqual(readLines(null), []);
});

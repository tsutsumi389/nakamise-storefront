import assert from "node:assert/strict";
import { test } from "node:test";
import { create } from "@bufbuild/protobuf";
import { OptionKind, ProductOptionSchema } from "@nakamise/contracts/catalog/v1/catalog_service";
import { CartLineSchema } from "@nakamise/contracts/order/v1/order_service";
import { answersLabel, changePart, mergeParts, optionFields, parseAnswers, partsOf, readAnswers, totalOf } from "./options.ts";

const taro = [{ option: "名入れ", value: "太郎" }];
const hanako = [{ option: "名入れ", value: "花子" }];

test("同じ答えは数を足し、違う答えは分ける", () => {
  const line = create(CartLineSchema, { quantity: 2n, customizations: [{ quantity: 2n, answers: [{ option: "名入れ", value: "太郎", extraYen: 500n, text: true }] }] });
  const one = (now: bigint) => now + 1n;
  assert.deepEqual(changePart(partsOf(line), taro, one), [{ quantity: 3n, answers: taro }]);
  const two = changePart(partsOf(line), hanako, one);
  assert.deepEqual(two, [{ quantity: 2n, answers: taro }, { quantity: 1n, answers: hanako }]);
  assert.equal(totalOf(two), 3n);
  assert.deepEqual(changePart(two, taro, () => 0n), [{ quantity: 1n, answers: hanako }]);
  assert.deepEqual(partsOf(create(CartLineSchema, { quantity: 2n })), [{ quantity: 2n, answers: [] }]);
});

test("ログイン前のカートと合わせる。2回合わせても増えない", () => {
  const once = mergeParts([{ quantity: 2n, answers: taro }], [{ quantity: 1n, answers: taro }, { quantity: 1n, answers: hanako }]);
  assert.deepEqual(once, [{ quantity: 2n, answers: taro }, { quantity: 1n, answers: hanako }]);
  assert.deepEqual(mergeParts([{ quantity: 2n, answers: taro }], once), once);
});

test("答えを読む", () => {
  const f = new FormData();
  f.set("sku", "a");
  f.set("option-名入れ", " 太郎 ");
  f.set("option-のし", "");
  assert.deepEqual(readAnswers(f), taro);
  assert.deepEqual(parseAnswers(JSON.stringify(taro)), taro);
  assert.deepEqual(parseAnswers("x"), []);
  assert.equal(answersLabel([...taro, { option: "包装", value: "箱" }]), "名入れ: 太郎\n包装: 箱");
  assert.equal(answersLabel([]), "選択なし");
});

test("入力欄の案内", () => {
  const [wrap, engrave] = optionFields([
    create(ProductOptionSchema, { name: "包装", kind: OptionKind.CHOICE, choices: [{ name: "袋" }, { name: "箱", extraYen: 200n }] }),
    create(ProductOptionSchema, { name: "名入れ", kind: OptionKind.TEXT, required: true, maxLength: 8, extraYen: 500n, note: "漢字かひらがな" }),
  ]);
  assert.deepEqual(wrap?.choices.map((c) => c.label), ["袋", "箱（＋200円）"]);
  assert.equal(wrap?.hint, "任意");
  assert.equal(engrave?.hint, "必須・＋500円・8文字まで・漢字かひらがな");
});

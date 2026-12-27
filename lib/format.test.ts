import assert from "node:assert/strict";
import { test } from "node:test";
import { listHref, points, priceRange, ratingLabel, shippingLabel, stockLabel, stockLevel, untilFreeShipping } from "./format.ts";

test("価格の幅", () => {
  assert.equal(priceRange([1200n]), "1,200円");
  assert.equal(priceRange([3000n, 1200n, 1200n]), "1,200円から3,000円");
  assert.equal(priceRange([]), "販売中の種類がありません");
});

test("在庫の段階", () => {
  assert.deepEqual([undefined, 0n, 5n, 6n].map(stockLevel), ["none", "none", "few", "many"]);
});

test("在庫の見せ方", () => {
  assert.equal(stockLabel(undefined), "売り切れ");
  assert.equal(stockLabel(0n), "売り切れ");
  assert.equal(stockLabel(5n), "残り5点");
  assert.equal(stockLabel(6n), "在庫あり");
});

test("送料", () => {
  assert.equal(shippingLabel(0n, 0n), "送料無料");
  assert.equal(shippingLabel(600n, 0n), "送料600円");
  assert.equal(shippingLabel(600n, 5000n), "送料600円。この店舗で5,000円以上買うと無料");
});

test("一覧のURL", () => {
  assert.equal(listHref({ q: undefined, category: "" }), "/");
  assert.equal(listHref({ q: "茶碗 白", page: "x" }), `/?${new URLSearchParams({ q: "茶碗 白", page: "x" })}`);
});

test("ポイントと評価を、画面の形にする", () => {
  assert.equal(points(1234n), "1,234ポイント");
  assert.equal(ratingLabel(45), "4.5");
});

test("送料無料までの額", () => {
  assert.equal(untilFreeShipping(3000n, 800n, 5000n), 2000n);
  assert.equal(untilFreeShipping(5000n, 800n, 5000n), undefined);
  assert.equal(untilFreeShipping(3000n, 0n, 5000n), undefined, "すでに無料");
  assert.equal(untilFreeShipping(3000n, 800n, 0n), undefined, "無料にならない店舗");
  assert.equal(untilFreeShipping(0n, 800n, 5000n), undefined, "買える商品がない");
});

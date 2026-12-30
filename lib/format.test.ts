import assert from "node:assert/strict";
import { test } from "node:test";
import { closedLabel, dateOnlyLabel, lastDay, listHref, points, priceRange, ratingLabel, regionalFees, shippingLabel, stockLabel, stockLevel, untilFreeShipping } from "./format.ts";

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
  const rule = (flatFeeYen: bigint, freeThresholdYen: bigint, ...fees: bigint[]) => ({ flatFeeYen, freeThresholdYen, regionalFees: fees.map((feeYen) => ({ feeYen })) });
  assert.equal(shippingLabel(rule(0n, 0n)), "送料無料");
  assert.equal(shippingLabel(rule(600n, 0n)), "送料600円");
  assert.equal(shippingLabel(rule(600n, 5000n)), "送料600円。この店舗で5,000円以上買うと無料");
  assert.equal(shippingLabel(rule(600n, 5000n, 1200n, 1500n)), "送料は届け先により600円から1,500円。この店舗で5,000円以上買うと無料");
  assert.equal(shippingLabel(rule(0n, 0n, 1500n)), "送料は届け先により無料から1,500円");
  const fee = (prefecture: string, feeYen: bigint) => ({ prefecture, feeYen });
  assert.deepEqual(regionalFees([fee("青森県", 1000n), fee("北海道", 1500n), fee("岩手県", 1000n)]), [{ fee: 1500n, prefectures: "北海道" }, { fee: 1000n, prefectures: "青森県、岩手県" }]);
});

test("発送の期限と休業日", () => {
  assert.equal(dateOnlyLabel("2027-01-05"), "1月5日（火）");
  const s = { closedWeekdays: [0, 6], closedPeriods: [{ firstDate: "2026-12-01", lastDate: "2026-12-02" }, { firstDate: "2026-12-30", lastDate: "2027-01-04" }, { firstDate: "2027-02-11", lastDate: "2027-02-11" }] };
  assert.equal(closedLabel(s, "2026-12-31"), "毎週日・土曜日、12月30日から1月4日、2月11日");
  assert.equal(closedLabel({ closedWeekdays: [], closedPeriods: s.closedPeriods }, "2027-03-01"), undefined);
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

test("特集の最後の日は、終わる時刻の直前の日", () => {
  assert.equal(lastDay({ seconds: BigInt(Date.parse("2027-05-10T00:00:00+09:00") / 1000) }), "5月9日(日)");
  assert.equal(lastDay({ seconds: BigInt(Date.parse("2027-05-09T18:00:00+09:00") / 1000) }), "5月9日(日)");
});

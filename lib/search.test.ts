import assert from "node:assert/strict";
import { test } from "node:test";
import { GiftService, SortOrder } from "@nakamise/contracts/search/v1/search_service";
import { activeFilters, canPersonalize, giftServices, isFiltered, isNewSearch, noFilters, readSearch, searchParams } from "./search.ts";

test("URLの条件を読み、同じURLに戻せる", () => {
  const params = { q: "湯のみ", category: "c", sort: "cheap", min: "500", max: "3000", stock: "1", rating: "40", engraving: "1", noshi: "1", page: "t", seen: "3" };
  const s = readSearch(params);
  assert.equal(s.sort, SortOrder.PRICE_ASC);
  assert.equal(s.min, 500n);
  assert.deepEqual(searchParams(s), params);
  assert.equal(isFiltered(s), true);
});

test("正しくない条件は使わず、逆の価格は入れ替える", () => {
  const s = readSearch({ q: " ", sort: "x", min: "-1", stock: "yes", rating: "99" });
  assert.deepEqual(Object.values(s).filter((v) => v !== undefined), []);
  const { min, max } = readSearch({ min: "900", max: "100" });
  assert.deepEqual([min, max], [100n, 900n]);
});

test("効いている絞り込みを、1つずつ外せる形で並べる", () => {
  const s = readSearch({ q: "皿", sort: "cheap", min: "500", max: "3000", stock: "1", rating: "40" });
  assert.deepEqual(activeFilters(s).map((f) => f.text), ["500円から3,000円まで", "評価4.0以上", "在庫あり"]);
  const left = activeFilters(s).map((f) => searchParams({ ...s, ...f.without }));
  assert.deepEqual([left[0]?.min, left[0]?.max, left[0]?.stock], [undefined, undefined, "1"]);
  assert.deepEqual([left[1]?.rating, left[1]?.min], [undefined, "500"]);
  assert.deepEqual([left[2]?.stock, left[2]?.rating], [undefined, "40"]);
  assert.deepEqual(activeFilters(readSearch({ max: "3000" })).map((f) => f.text), ["3,000円まで"]);
  assert.deepEqual(activeFilters(readSearch({ q: "皿", sort: "cheap" })), []);
});

test("おすすめ順で探しているときだけ、その人に合わせる", () => {
  assert.equal(canPersonalize(readSearch({ q: "皿" })), true);
  assert.equal(canPersonalize(readSearch({ category: "c", min: "500" })), true);
  assert.equal(canPersonalize(readSearch({ q: "皿", sort: "cheap" })), false);
  assert.equal(canPersonalize(readSearch({ stock: "1" })), false);
});

test("見た回数は、続きのページにだけ付ける", () => {
  assert.equal(readSearch({ q: "皿", seen: "3" }).seen, undefined);
  assert.equal(readSearch({ q: "皿", page: "24", seen: "0" }).seen, 0);
  assert.equal(readSearch({ q: "皿", page: "24", seen: "x" }).seen, undefined);
  assert.equal(searchParams({ q: "皿", seen: 3 }).seen, undefined);
});

test("名入れとのしで絞り込み、1つずつ外せる", () => {
  const s = readSearch({ engraving: "1", noshi: "1" });
  assert.deepEqual(giftServices(s), [GiftService.ENGRAVING, GiftService.NOSHI]);
  assert.deepEqual(activeFilters(s).map((f) => f.text), ["名入れできる", "のし対応"]);
  assert.deepEqual(giftServices({ ...s, ...activeFilters(s)[0]?.without }), [GiftService.NOSHI]);
  assert.equal(isFiltered({ ...s, ...noFilters }), false);
  assert.deepEqual(giftServices(readSearch({ noshi: "yes" })), []);
});

test("言葉を入れて探したときだけ、探された言葉として数える", () => {
  assert.equal(isNewSearch(readSearch({ q: "皿" })), true);
  for (const more of [{ q: "" }, { page: "24" }, { noshi: "1" }, { category: "c" }, { sort: "new" }]) assert.equal(isNewSearch(readSearch({ q: "皿", ...more })), false);
});

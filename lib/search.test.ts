import assert from "node:assert/strict";
import { test } from "node:test";
import { SortOrder } from "@nakamise/contracts/search/v1/search_service";
import { activeFilters, isFiltered, readSearch, searchParams } from "./search.ts";

test("URLの条件を読み、同じURLに戻せる", () => {
  const params = { q: "湯のみ", category: "c", sort: "cheap", min: "500", max: "3000", stock: "1", rating: "40", page: "t" };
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

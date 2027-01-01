import assert from "node:assert/strict";
import { test } from "node:test";
import { create } from "@bufbuild/protobuf";
import { SuggestSearchResponseSchema } from "@nakamise/contracts/search/v1/search_service";
import { choicesOf, moved } from "./suggest-list.ts";

test("候補を、言葉、カテゴリ、店舗、商品の順に並べる", () => {
  const r = create(SuggestSearchResponseSchema, {
    queries: ["赤 手ぬぐい"], categories: [{ categoryId: "c", name: "布もの" }], shops: [{ shopId: "s", name: "花川" }],
    products: [{ productId: "p", name: "手ぬぐい", imageUrl: "https://img/1", minPriceYen: 1200n, maxPriceYen: 1500n }, { productId: "q", name: "皿", minPriceYen: 800n, maxPriceYen: 800n }],
  });
  assert.deepEqual(choicesOf(r), [
    { kind: "query", text: "赤 手ぬぐい", href: `/?${new URLSearchParams({ q: "赤 手ぬぐい" })}` },
    { kind: "category", text: "布もの", href: "/?category=c" },
    { kind: "shop", text: "花川", href: "/shops/s" },
    { kind: "product", text: "手ぬぐい", href: "/products/p", image: "https://img/1", price: "1,200円から" },
    { kind: "product", text: "皿", href: "/products/q", image: "", price: "800円" },
  ]);
});

test("矢印キーは、検索欄と候補の間を回る", () => {
  assert.deepEqual([moved(-1, 1, 3), moved(2, 1, 3), moved(-1, -1, 3), moved(0, -1, 3)], [0, -1, 2, -1]);
});

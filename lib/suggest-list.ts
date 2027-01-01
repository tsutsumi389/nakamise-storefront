import type { SuggestSearchResponse } from "@nakamise/contracts/search/v1/search_service";
import { listHref, yen } from "./format.ts";

/** 検索欄の下に出す候補の1つ。選ぶと href を開く。 */
export type Choice = { kind: "query" | "category" | "shop" | "product"; text: string; href: string; /** 商品だけ。なければ空。 */ image?: string; price?: string };

/** search の候補を、見せる順に並べ、画面のプログラムに渡せる形にする。 */
export function choicesOf(r: Pick<SuggestSearchResponse, "queries" | "categories" | "shops" | "products">): Choice[] {
  return [
    ...r.queries.map((q): Choice => ({ kind: "query", text: q, href: listHref({ q }) })),
    ...r.categories.map((c): Choice => ({ kind: "category", text: c.name, href: listHref({ category: c.categoryId }) })),
    ...r.shops.map((s): Choice => ({ kind: "shop", text: s.name, href: `/shops/${s.shopId}` })),
    ...r.products.map((p): Choice => ({
      kind: "product", text: p.name, href: `/products/${p.productId}`, image: p.imageUrl,
      price: `${yen(p.minPriceYen)}${p.minPriceYen !== p.maxPriceYen ? "から" : ""}`,
    })),
  ];
}

/** 矢印キーで動いた先。-1 は検索欄で、端まで行くと検索欄に戻る。 */
export const moved = (at: number, by: 1 | -1, count: number) => ((at + 1 + by + count + 1) % (count + 1)) - 1;

import { SortOrder } from "@nakamise/contracts/search/v1/search_service";

/** 商品を探す条件。URLの問い合わせの部分と、そのまま行き来する。 */
export type SearchQuery = {
  q?: string;
  category?: string;
  sort?: SortOrder;
  min?: bigint;
  max?: bigint;
  stock?: boolean;
  /** 評価の平均の下限。10倍した整数。 */
  rating?: number;
  page?: string;
};

export const sorts = [
  { value: SortOrder.UNSPECIFIED, key: "", text: "おすすめ順" },
  { value: SortOrder.POPULAR, key: "popular", text: "売れている順" },
  { value: SortOrder.RATING, key: "rating", text: "評価の高い順" },
  { value: SortOrder.NEWEST, key: "new", text: "新しい順" },
  { value: SortOrder.PRICE_ASC, key: "cheap", text: "安い順" },
  { value: SortOrder.PRICE_DESC, key: "expensive", text: "高い順" },
];

type Params = Record<string, string | string[] | undefined>;

const yen = (s: string | undefined) => (s && /^\d{1,9}$/.test(s) && s !== "0" ? BigInt(s) : undefined);

/** 正しくない条件は、なかったことにする。 */
export function readSearch(params: Params): SearchQuery {
  const one = (k: string) => { const v = params[k]; return (Array.isArray(v) ? v[0] : v)?.trim() || undefined; };
  let [min, max] = [yen(one("min")), yen(one("max"))];
  if (min && max && min > max) [min, max] = [max, min];
  return {
    q: one("q")?.slice(0, 100), category: one("category"), sort: sorts.find((s) => s.key && s.key === one("sort"))?.value, min, max,
    stock: one("stock") === "1" || undefined, rating: ["30", "40", "45"].includes(one("rating") ?? "") ? Number(one("rating")) : undefined, page: one("page"),
  };
}

/** 条件を URL の形にする。空の条件は入れない。 */
export function searchParams(s: SearchQuery): Record<string, string | undefined> {
  return {
    q: s.q, category: s.category, sort: sorts.find((o) => o.value === s.sort)?.key, min: s.min?.toString(), max: s.max?.toString(),
    stock: s.stock ? "1" : undefined, rating: s.rating?.toString(), page: s.page,
  };
}

/** 絞り込みと並べ替えをしているか。 */
export const isFiltered = (s: SearchQuery) => !!(s.sort || s.min || s.max || s.stock || s.rating);

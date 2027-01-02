import { GiftService, SortOrder } from "@nakamise/contracts/search/v1/search_service";
import { ratingLabel, yen as yenLabel } from "./format.ts";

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
  engraving?: boolean;
  noshi?: boolean;
  page?: string;
  /** 最初のページを開いたときまでに、商品を見た回数。続きのページにだけ付ける。 */
  seen?: number;
};

export const sorts = [
  { value: SortOrder.UNSPECIFIED, key: "", text: "おすすめ順" },
  { value: SortOrder.POPULAR, key: "popular", text: "売れている順" },
  { value: SortOrder.RATING, key: "rating", text: "評価の高い順" },
  { value: SortOrder.NEWEST, key: "new", text: "新しい順" },
  { value: SortOrder.PRICE_ASC, key: "cheap", text: "安い順" },
  { value: SortOrder.PRICE_DESC, key: "expensive", text: "高い順" },
];

/** 贈り物のための絞り込み。key は、URLと入力欄の名前。 */
export const gifts = [
  { key: "engraving", text: "名入れできる", value: GiftService.ENGRAVING },
  { key: "noshi", text: "のし対応", value: GiftService.NOSHI },
] as const;

/** 絞り込みをすべて外すための変更。 */
export const noFilters: SearchQuery = { min: undefined, max: undefined, rating: undefined, stock: undefined, engraving: undefined, noshi: undefined };

export const giftServices = (s: SearchQuery) => gifts.filter((g) => s[g.key]).map((g) => g.value);

type Params = Record<string, string | string[] | undefined>;

const yen = (s: string | undefined) => (s && /^\d{1,9}$/.test(s) && s !== "0" ? BigInt(s) : undefined);

/** 正しくない条件は、なかったことにする。 */
export function readSearch(params: Params): SearchQuery {
  const one = (k: string) => { const v = params[k]; return (Array.isArray(v) ? v[0] : v)?.trim() || undefined; };
  let [min, max] = [yen(one("min")), yen(one("max"))];
  if (min && max && min > max) [min, max] = [max, min];
  const page = one("page");
  return {
    q: one("q")?.slice(0, 100), category: one("category"), sort: sorts.find((s) => s.key && s.key === one("sort"))?.value, min, max,
    stock: one("stock") === "1" || undefined, rating: ["30", "40", "45"].includes(one("rating") ?? "") ? Number(one("rating")) : undefined,
    engraving: one("engraving") === "1" || undefined, noshi: one("noshi") === "1" || undefined, page,
    seen: page && /^\d{1,9}$/.test(one("seen") ?? "") ? Number(one("seen")) : undefined,
  };
}

/** 条件を URL の形にする。空の条件は入れない。 */
export function searchParams(s: SearchQuery): Record<string, string | undefined> {
  return {
    q: s.q, category: s.category, sort: sorts.find((o) => o.value === s.sort)?.key, min: s.min?.toString(), max: s.max?.toString(),
    stock: s.stock ? "1" : undefined, rating: s.rating?.toString(),
    engraving: s.engraving ? "1" : undefined, noshi: s.noshi ? "1" : undefined, page: s.page, seen: s.page ? s.seen?.toString() : undefined,
  };
}

/** いま効いている絞り込みと、それだけを外すための変更。 */
export function activeFilters(s: SearchQuery): { text: string; without: SearchQuery }[] {
  const { min, max } = s;
  return [
    ...(min || max ? [{ text: `${min ? `${yenLabel(min)}から` : ""}${max ? `${yenLabel(max)}まで` : ""}`, without: { min: undefined, max: undefined } }] : []),
    ...(s.rating ? [{ text: `評価${ratingLabel(s.rating)}以上`, without: { rating: undefined } }] : []),
    ...(s.stock ? [{ text: "在庫あり", without: { stock: undefined } }] : []),
    ...gifts.filter((g) => s[g.key]).map((g) => ({ text: g.text, without: { [g.key]: undefined } })),
  ];
}

/** 絞り込みと並べ替えをしているか。 */
export const isFiltered = (s: SearchQuery) => !!(s.sort || s.min || s.max || s.stock || s.rating || s.engraving || s.noshi);

/** その人に合わせて並べてよい検索か。言葉かカテゴリで探し、おすすめ順で見ているときだけ。 */
export const canPersonalize = (s: SearchQuery) => !s.sort && !!(s.q || s.category);

/** 探された言葉として数える検索か。絞り込みや続きのページでは、同じ言葉を二重に数えないように除く。 */
export const isNewSearch = (s: SearchQuery) => !!s.q && !s.category && !s.page && !isFiltered(s);

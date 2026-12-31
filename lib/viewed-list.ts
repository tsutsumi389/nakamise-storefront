// 見た商品の記録。見た回数の合計と、新しい順に並べた商品のIDを . でつないで、ブラウザーの Cookie にだけ入れる。
// 同じ商品をもう一度見たら、前の記録を残したまま先頭に加える。検索の続きのページを、最初のページを開いたときの記録で並べるため。

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/** 覚えておく商品の数。 */
export const maxViewed = 20;
/** Cookie に入れる記録の数。maxViewed より多い分だけ、前の時点に戻れる。 */
const maxLog = 35;

export const isProductId = (id: unknown): id is string => typeof id === "string" && uuid.test(id);

const log = (cookie: string | undefined) => (cookie ?? "").split(".").filter(isProductId);

/** これまでに見た回数。続きのページで asOf に渡すと、いまと同じ記録を読める。 */
export const countViewed = (cookie: string | undefined): number => {
  const n = /^(\d{1,9})\./.exec(cookie ?? "")?.[1];
  return n ? Number(n) : log(cookie).length;
};

/** 見た商品。新しい順で、同じ商品は1回だけ。asOf を渡すと、見た回数がその数だったときの記録を返す。 */
export function readViewed(cookie: string | undefined, asOf = Infinity): string[] {
  return [...new Set(log(cookie).slice(Math.max(0, countViewed(cookie) - asOf)))].slice(0, maxViewed);
}

/** 見た商品を先頭に加える。続けて同じ商品を見たときは変えない。 */
export function addViewed(cookie: string | undefined, id: string): string {
  const list = log(cookie);
  return list[0] === id ? (cookie ?? "") : [countViewed(cookie) + 1, id, ...list].slice(0, maxLog + 1).join(".");
}

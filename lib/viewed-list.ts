// 見た商品の記録。新しい順に並べた商品のIDを . でつないで、ブラウザーの Cookie にだけ入れる。

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/** 覚えておく商品の数。 */
export const maxViewed = 20;

export const isProductId = (id: unknown): id is string => typeof id === "string" && uuid.test(id);

export const readViewed = (cookie: string | undefined): string[] =>
  [...new Set((cookie ?? "").split(".").filter(isProductId))].slice(0, maxViewed);

/** 見た商品を先頭に加える。前に見ていれば、先頭に移す。 */
export const addViewed = (list: string[], id: string): string => [id, ...list.filter((v) => v !== id)].slice(0, maxViewed).join(".");

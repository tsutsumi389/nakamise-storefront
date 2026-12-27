const yenFormat = new Intl.NumberFormat("ja-JP");

export const yen = (n: bigint) => `${yenFormat.format(n)}円`;
export const points = (n: bigint) => `${yenFormat.format(n)}ポイント`;

/** 10倍した評価を 4.5 の形にする。 */
export const ratingLabel = (x10: number) => (x10 / 10).toFixed(1);

/** 価格の幅。販売中のSKUの税込み価格を渡す。 */
export function priceRange(prices: bigint[]): string {
  if (prices.length === 0) return "販売中の種類がありません";
  const min = prices.reduce((a, b) => (b < a ? b : a));
  const max = prices.reduce((a, b) => (b > a ? b : a));
  return min === max ? yen(min) : `${yen(min)}から${yen(max)}`;
}

/** 在庫の段階。色分けに使う。 */
export function stockLevel(available: bigint | undefined): "none" | "few" | "many" {
  if (available === undefined || available <= 0n) return "none";
  return available <= 5n ? "few" : "many";
}

/** 在庫の見せ方。正確な数は、残りが少ないときだけ見せる。 */
export function stockLabel(available: bigint | undefined): string {
  return { none: "売り切れ", few: `残り${available}点`, many: "在庫あり" }[stockLevel(available)];
}

export function shippingLabel(flatFee: bigint, freeThreshold: bigint): string {
  if (flatFee === 0n) return "送料無料";
  return freeThreshold > 0n
    ? `送料${yen(flatFee)}。この店舗で${yen(freeThreshold)}以上買うと無料`
    : `送料${yen(flatFee)}`;
}

/** あといくら買うと送料無料になるか。すでに無料か、無料にならない店舗では undefined。 */
export function untilFreeShipping(itemsTotal: bigint, fee: bigint, freeThreshold: bigint | undefined): bigint | undefined {
  return freeThreshold && fee > 0n && itemsTotal > 0n && itemsTotal < freeThreshold ? freeThreshold - itemsTotal : undefined;
}

/** 一覧のURLを作る。空の条件は入れない。 */
export function listHref(params: Record<string, string | undefined>): string {
  const q = new URLSearchParams(Object.entries(params).filter((e): e is [string, string] => !!e[1]));
  return q.size > 0 ? `/?${q}` : "/";
}

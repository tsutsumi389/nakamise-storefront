const yenFormat = new Intl.NumberFormat("ja-JP");

export const yen = (n: bigint) => `${yenFormat.format(n)}円`;

/** 価格の幅。販売中のSKUの税込み価格を渡す。 */
export function priceRange(prices: bigint[]): string {
  if (prices.length === 0) return "販売中の種類がありません";
  const min = prices.reduce((a, b) => (b < a ? b : a));
  const max = prices.reduce((a, b) => (b > a ? b : a));
  return min === max ? yen(min) : `${yen(min)}から${yen(max)}`;
}

/** 在庫の見せ方。正確な数は、残りが少ないときだけ見せる。 */
export function stockLabel(available: bigint | undefined): string {
  if (available === undefined || available <= 0n) return "売り切れ";
  return available <= 5n ? `残り${available}点` : "在庫あり";
}

export function shippingLabel(flatFee: bigint, freeThreshold: bigint): string {
  if (flatFee === 0n) return "送料無料";
  return freeThreshold > 0n
    ? `送料${yen(flatFee)}。この店舗で${yen(freeThreshold)}以上買うと無料`
    : `送料${yen(flatFee)}`;
}

/** 一覧のURLを作る。空の条件は入れない。 */
export function listHref(params: Record<string, string | undefined>): string {
  const q = new URLSearchParams(Object.entries(params).filter((e): e is [string, string] => !!e[1]));
  return q.size > 0 ? `/?${q}` : "/";
}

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

type ShippingRule = { flatFeeYen: bigint; freeThresholdYen: bigint; regionalFees: { feeYen: bigint }[] };

export function shippingLabel({ flatFeeYen, freeThresholdYen, regionalFees }: ShippingRule): string {
  const fees = [flatFeeYen, ...regionalFees.map((r) => r.feeYen)];
  const min = fees.reduce((a, b) => (b < a ? b : a));
  const max = fees.reduce((a, b) => (b > a ? b : a));
  if (max === 0n) return "送料無料";
  const fee = min === max ? `送料${yen(max)}` : `送料は届け先により${min === 0n ? "無料" : yen(min)}から${yen(max)}`;
  return freeThresholdYen > 0n ? `${fee}。この店舗で${yen(freeThresholdYen)}以上買うと無料` : fee;
}

/** 送料が同じ都道府県をまとめる。高い順。 */
export function regionalFees(fees: { prefecture: string; feeYen: bigint }[]): { fee: bigint; prefectures: string }[] {
  const by = Map.groupBy(fees, (f) => f.feeYen);
  return [...by].sort(([a], [b]) => (a < b ? 1 : -1)).map(([fee, list]) => ({ fee, prefectures: list.map((f) => f.prefecture).join("、") }));
}

const week = "日月火水木金土";
const monthDay = (date: string) => { const [, m, d] = date.split("-").map(Number); return `${m}月${d}日`; };

/** 2027-01-05 を 1月5日（火）にする。 */
export const dateOnlyLabel = (date: string) => `${monthDay(date)}（${week[new Date(`${date}T00:00:00Z`).getUTCDay()]}）`;

/** 店舗の休業日。終わった期間は除く。なければ undefined。today は日本時間の YYYY-MM-DD。 */
export function closedLabel(s: { closedWeekdays: number[]; closedPeriods: { firstDate: string; lastDate: string }[] }, today: string): string | undefined {
  const weekly = s.closedWeekdays.length > 0 ? [`毎週${s.closedWeekdays.map((d) => week[d]).join("・")}曜日`] : [];
  const periods = s.closedPeriods.filter((p) => p.lastDate >= today).map((p) => (p.firstDate === p.lastDate ? monthDay(p.firstDate) : `${monthDay(p.firstDate)}から${monthDay(p.lastDate)}`));
  return [...weekly, ...periods].join("、") || undefined;
}

/** 日本時間の、いまの日付。YYYY-MM-DD の形。 */
export const todayInJapan = () => new Date(Date.now() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);

/** あといくら買うと送料無料になるか。すでに無料か、無料にならない店舗では undefined。 */
export function untilFreeShipping(itemsTotal: bigint, fee: bigint, freeThreshold: bigint | undefined): bigint | undefined {
  return freeThreshold && fee > 0n && itemsTotal > 0n && itemsTotal < freeThreshold ? freeThreshold - itemsTotal : undefined;
}

/** 一覧のURLを作る。空の条件は入れない。 */
export function listHref(params: Record<string, string | undefined>): string {
  const q = new URLSearchParams(Object.entries(params).filter((e): e is [string, string] => !!e[1]));
  return q.size > 0 ? `/?${q}` : "/";
}

const featureDay = new Intl.DateTimeFormat("ja-JP", { month: "long", day: "numeric", weekday: "short", timeZone: "Asia/Tokyo" });
/** 終わる時刻から、日本時間での最後の日を書く。0時に終わるときは、その前の日になる。 */
export const lastDay = (t: { seconds: bigint }) => featureDay.format((Number(t.seconds) - 1) * 1000);

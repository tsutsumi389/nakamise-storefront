import { points } from "./format.ts";
import { isPersonalized } from "./options.ts";
import { CanceledBy, CartIssue, type Order, OrderFailureReason, OrderStatus, type Return, ReturnReason, ReturnStatus, type SellerOrder, SellerOrderStatus } from "@nakamise/contracts/order/v1/order_service";

export const failureLabel: Record<number, string> = {
  [OrderFailureReason.UNSPECIFIED]: "注文できませんでした。代金は受け取っていません。",
  [OrderFailureReason.PAYMENT_DECLINED]: "カード会社に断られました。別のカードでお試しください。代金は受け取っていません。",
  [OrderFailureReason.AUTHENTICATION_FAILED]: "本人認証が完了しませんでした。代金は受け取っていません。",
  [OrderFailureReason.EXPIRED]: "時間内に支払いが終わりませんでした。代金は受け取っていません。",
  [OrderFailureReason.OUT_OF_STOCK]: "支払いの間に売り切れました。代金は受け取っていません。",
  [OrderFailureReason.DISCOUNT_UNAVAILABLE]: "クーポンかポイントが使えなくなりました。代金は受け取っていません。",
};

/** held は、この商品の在庫を、本人の支払いの途中の注文が押さえているか。 */
export function issueLabel(issue: CartIssue, available: bigint, held = false): string | undefined {
  switch (issue) {
    case CartIssue.UNSPECIFIED: return undefined;
    case CartIssue.OUT_OF_STOCK: return held ? "支払いの途中の注文で、在庫を押さえています" : "売り切れました";
    case CartIssue.INSUFFICIENT_STOCK: return held ? `支払いの途中の注文で押さえた分のほかに、在庫は残り${available}点です` : `在庫は残り${available}点です`;
    case CartIssue.OPTIONS_CHANGED: return "店舗が選択肢を変えました。カートから外して、入れ直してください";
    default: return "いまは購入できません";
  }
}

export function sellerOrderLabel(s: SellerOrder): string {
  switch (s.status) {
    case SellerOrderStatus.CONFIRMED: return "発送待ち";
    case SellerOrderStatus.PREPARING: return "発送の準備中";
    case SellerOrderStatus.SHIPPED: return "発送しました";
    case SellerOrderStatus.DELIVERED: return "お届け済み";
    case SellerOrderStatus.CANCELED: return s.canceledBy === CanceledBy.BUYER ? "取り消しました" : "店舗の都合で取り消されました";
    default: return "支払いの確認中";
  }
}

const stages = [
  [SellerOrderStatus.CONFIRMED, "注文"], [SellerOrderStatus.PREPARING, "発送の準備"], [SellerOrderStatus.SHIPPED, "発送"], [SellerOrderStatus.DELIVERED, "お届け"],
] as const;

/** 注文から届くまでの段階。取り消したか、支払いが済んでいなければ空。 */
export function progressOf(s: Pick<SellerOrder, "status">): { text: string; done: boolean; now: boolean }[] {
  const at = stages.findIndex(([status]) => status === s.status);
  return at < 0 ? [] : stages.map(([, text], i) => ({ text, done: i <= at, now: i === at }));
}

/** 返金の進み具合。取り消していなければ undefined。 */
export function refundLabel(s: SellerOrder, yen: (n: bigint) => string): string | undefined {
  if (s.status !== SellerOrderStatus.CANCELED) return undefined;
  const back = s.points > 0n ? `${points(s.points)}を戻しました。` : "";
  if (chargedYen(s) === 0n) return back || "カードで支払った分はありません。";
  return back + (s.refundedYen > 0n ? `${yen(s.refundedYen)}を返金しました。` : `${yen(chargedYen(s))}の返金を手続きしています。`);
}

/** カードで支払った額のうち、この店舗の分。 */
export const chargedYen = (s: SellerOrder) => s.totalYen - s.mallDiscountYen - s.points;

/** 結果を待っている注文か。画面を自動で更新するかどうかに使う。 */
export const isPending = (o: Order) =>
  o.status === OrderStatus.AWAITING_PAYMENT || o.sellerOrders.some((s) => (s.status === SellerOrderStatus.CANCELED && s.refundedYen < chargedYen(s)) || s.returns.some((r) => r.status === ReturnStatus.REFUNDING));

/** 支払いの途中の注文のうち最も新しいものと、支払いの途中の注文が在庫を押さえている種類。なければ undefined。 */
export function unpaidOf(orders: Order[]): { id: string; skus: Set<string> } | undefined {
  const waiting = orders.filter((o) => o.status === OrderStatus.AWAITING_PAYMENT);
  return waiting[0] && { id: waiting[0].id, skus: new Set(waiting.flatMap((o) => o.sellerOrders.flatMap((s) => s.lines.map((l) => l.skuId)))) };
}

export const returnReasons = [
  { value: ReturnReason.DEFECTIVE, text: "壊れている、または汚れている" },
  { value: ReturnReason.WRONG_ITEM, text: "注文と違う商品が届いた" },
  { value: ReturnReason.CHANGED_MIND, text: "自分の都合" },
];

/** 返品の進み具合。 */
export function returnLabel(r: Return, yen: (n: bigint) => string): string {
  const back = r.refundPoints > 0n ? `${points(r.refundPoints)}を戻しました。` : "";
  switch (r.status) {
    case ReturnStatus.REQUESTED: return "返品を申し込みました。店舗の返事を待っています。";
    case ReturnStatus.APPROVED: return "店舗が返品を認めました。商品を店舗へ送り返してください。";
    case ReturnStatus.REJECTED: return "店舗が返品を断りました。";
    case ReturnStatus.REFUNDING: return `検品が済みました。${back}${yen(r.refundYen)}の返金を手続きしています。`;
    case ReturnStatus.REFUNDED: return `返品が済みました。${back}${r.refundYen > 0n ? `${yen(r.refundYen)}を返金しました。` : ""}`;
    default: return "検品の結果、返品を受け入れられませんでした。";
  }
}

export type ReturnItem = { skuId: string; name: string; max: number; personalized: boolean };

/** まだ返せる商品と、その数。 */
export function returnItems(s: SellerOrder): ReturnItem[] {
  return s.lines.map((l) => {
    const returned = s.returns.flatMap((r) => r.lines).filter((r) => r.skuId === l.skuId).reduce((n, r) => n + r.acceptedQuantity, 0n);
    return { skuId: l.skuId, name: `${l.productName}${l.skuName && `（${l.skuName}）`}`, max: Number(l.quantity - returned), personalized: isPersonalized(l) };
  }).filter((i) => i.max > 0);
}

const date = new Intl.DateTimeFormat("ja-JP", { dateStyle: "long", timeStyle: "short", timeZone: "Asia/Tokyo" });
export const dateLabel = (seconds: bigint | undefined) => (seconds === undefined ? "" : date.format(Number(seconds) * 1000));

const day = new Intl.DateTimeFormat("ja-JP", { dateStyle: "long", timeZone: "Asia/Tokyo" });
export const dayLabel = (seconds: bigint | undefined) => (seconds === undefined ? "" : day.format(Number(seconds) * 1000));

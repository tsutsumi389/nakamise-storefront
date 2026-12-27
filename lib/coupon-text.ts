import { CouponIssue } from "@nakamise/contracts/order/v1/order_service";
import { type Coupon, PointEntryKind } from "@nakamise/contracts/promotion/v1/promotion_service";
import { yen } from "./format.ts";

export const couponIssueLabel: Record<number, string> = {
  [CouponIssue.NOT_FOUND]: "このクーポンは使えません。コードと使える期間を確かめてください。",
  [CouponIssue.MIN_PURCHASE]: "このクーポンを使える額に届いていないか、対象の店舗の商品がありません。",
  [CouponIssue.USED_UP]: "このクーポンは、使える回数の上限に達しました。",
};

/** 値引きの内容。例: 10%引き（1,000円まで） */
export function discountLabel(c: Coupon["content"]): string {
  if (!c) return "";
  if (c.amountYen > 0n) return `${yen(c.amountYen)}引き`;
  return `${c.percent}%引き${c.maxDiscountYen > 0n ? `（${yen(c.maxDiscountYen)}まで）` : ""}`;
}

const until = new Intl.DateTimeFormat("ja-JP", { dateStyle: "long", timeZone: "Asia/Tokyo" });

/** 使える条件。shopName は、店舗のクーポンでだけ渡す。 */
export function conditionLabel(c: Coupon["content"], shopName?: string): string {
  const parts = [shopName && `${shopName}の商品だけ`, c && c.minPurchaseYen > 0n && `${yen(c.minPurchaseYen)}以上`, c?.endsAt && `${until.format(Number(c.endsAt.seconds) * 1000 - 1)}まで`];
  return parts.filter(Boolean).join("、");
}

export const pointKindLabel: Record<number, string> = {
  [PointEntryKind.EARNED]: "買い物でもらった",
  [PointEntryKind.USED]: "買い物で使った",
  [PointEntryKind.RETURNED]: "取消や返品で戻った",
  [PointEntryKind.EXPIRED]: "期限が切れた",
  [PointEntryKind.CORRECTED]: "返品で減った",
};

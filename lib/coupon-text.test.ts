import assert from "node:assert/strict";
import { test } from "node:test";
import { create } from "@bufbuild/protobuf";
import { CouponContentSchema } from "@nakamise/contracts/promotion/v1/promotion_service";
import { conditionLabel, discountLabel } from "./coupon-text.ts";

test("値引きと条件を、短い文にする", () => {
  // 日本時間の1月1日0時に終わるクーポンは、12月31日まで使える。
  const endsAt = { seconds: BigInt(Date.UTC(2026, 11, 31, 15) / 1000), nanos: 0 };
  const c = create(CouponContentSchema, { percent: 10, maxDiscountYen: 1000n, minPurchaseYen: 3000n, endsAt });
  assert.equal(discountLabel(c), "10%引き（1,000円まで）");
  assert.equal(conditionLabel(c, "うつわ屋"), "うつわ屋の商品だけ、3,000円以上、2026年12月31日まで");
  assert.equal(discountLabel(create(CouponContentSchema, { amountYen: 500n })), "500円引き");
});

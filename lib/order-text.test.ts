import assert from "node:assert/strict";
import { test } from "node:test";
import { create } from "@bufbuild/protobuf";
import { ReturnSchema, ReturnStatus, SellerOrderSchema, SellerOrderStatus } from "@nakamise/contracts/order/v1/order_service";
import { progressOf, refundLabel, returnItems, returnLabel } from "./order-text.ts";

test("受け入れた数を除いて、まだ返せる数を出す", () => {
  const s = create(SellerOrderSchema, {
    lines: [{ skuId: "a", productName: "茶碗", skuName: "藍", quantity: 3n }, { skuId: "b", productName: "箸", quantity: 1n }],
    returns: [{ status: ReturnStatus.REFUNDED, refundYen: 1200n, lines: [{ skuId: "a", quantity: 2n, acceptedQuantity: 1n }, { skuId: "b", quantity: 1n, acceptedQuantity: 1n }] }],
  });
  assert.deepEqual(returnItems(s), [{ skuId: "a", name: "茶碗（藍）", max: 2, personalized: false }]);
  assert.equal(returnLabel(s.returns[0]!, (n) => `${n}円`), "返品が済みました。1200円を返金しました。");
});

test("ポイントで支払った分は、戻したポイントとして見せる", () => {
  const s = create(SellerOrderSchema, { status: SellerOrderStatus.CANCELED, totalYen: 1000n, mallDiscountYen: 100n, points: 300n });
  const yen = (n: bigint) => `${n}円`;
  assert.equal(refundLabel(s, yen), "300ポイントを戻しました。600円の返金を手続きしています。");
  assert.equal(refundLabel({ ...s, points: 900n }, yen), "900ポイントを戻しました。");
  assert.equal(returnLabel(create(ReturnSchema, { status: ReturnStatus.REFUNDED, refundPoints: 200n }), yen), "返品が済みました。200ポイントを戻しました。");
});

test("注文から届くまでの段階", () => {
  const at = (status: SellerOrderStatus) => progressOf({ status });
  assert.deepEqual(at(SellerOrderStatus.PREPARING).map((p) => p.done), [true, true, false, false]);
  assert.equal(at(SellerOrderStatus.SHIPPED).find((p) => p.now)?.text, "発送");
  assert.ok(at(SellerOrderStatus.DELIVERED).every((p) => p.done));
  assert.deepEqual(at(SellerOrderStatus.CANCELED), []);
  assert.deepEqual(at(SellerOrderStatus.UNSPECIFIED), []);
});

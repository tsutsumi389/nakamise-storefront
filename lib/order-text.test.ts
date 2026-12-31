import assert from "node:assert/strict";
import { test } from "node:test";
import { create } from "@bufbuild/protobuf";
import { CartIssue, OrderSchema, OrderStatus, ReturnSchema, ReturnStatus, SellerOrderSchema, SellerOrderStatus } from "@nakamise/contracts/order/v1/order_service";
import { issueLabel, progressOf, refundLabel, returnItems, returnLabel, unpaidOf } from "./order-text.ts";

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

test("支払いの途中の注文が押さえた在庫は、売り切れと見せない", () => {
  const order = (id: string, status: OrderStatus, skuId: string) => create(OrderSchema, { id, status, sellerOrders: [{ lines: [{ skuId, quantity: 1n }] }] });
  const unpaid = unpaidOf([order("3", OrderStatus.CONFIRMED, "c"), order("2", OrderStatus.AWAITING_PAYMENT, "a"), order("1", OrderStatus.AWAITING_PAYMENT, "b")]);
  assert.deepEqual(unpaid, { id: "2", skus: new Set(["a", "b"]) });
  assert.equal(unpaidOf([order("3", OrderStatus.CONFIRMED, "c")]), undefined);
  assert.equal(issueLabel(CartIssue.OUT_OF_STOCK, 0n), "売り切れました");
  assert.equal(issueLabel(CartIssue.OUT_OF_STOCK, 0n, true), "支払いの途中の注文で、在庫を押さえています");
  assert.equal(issueLabel(CartIssue.INSUFFICIENT_STOCK, 1n, true), "支払いの途中の注文で押さえた分のほかに、在庫は残り1点です");
});

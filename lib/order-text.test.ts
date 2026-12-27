import assert from "node:assert/strict";
import { test } from "node:test";
import { create } from "@bufbuild/protobuf";
import { ReturnStatus, SellerOrderSchema } from "@nakamise/contracts/order/v1/order_service";
import { returnItems, returnLabel } from "./order-text.ts";

test("受け入れた数を除いて、まだ返せる数を出す", () => {
  const s = create(SellerOrderSchema, {
    lines: [{ skuId: "a", productName: "茶碗", skuName: "藍", quantity: 3n }, { skuId: "b", productName: "箸", quantity: 1n }],
    returns: [{ status: ReturnStatus.REFUNDED, refundYen: 1200n, lines: [{ skuId: "a", quantity: 2n, acceptedQuantity: 1n }, { skuId: "b", quantity: 1n, acceptedQuantity: 1n }] }],
  });
  assert.deepEqual(returnItems(s), [{ skuId: "a", name: "茶碗（藍）", max: 2 }]);
  assert.equal(returnLabel(s.returns[0]!, (n) => `${n}円`), "返品が済み、1200円を返金しました。");
});

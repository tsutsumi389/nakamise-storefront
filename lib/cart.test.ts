import assert from "node:assert/strict";
import { test } from "node:test";
import { addedQuantity } from "./cart.ts";

test("カートにある数に足す", () => {
  assert.deepEqual(addedQuantity(0n, 3n, 24n), { quantity: 3n });
  assert.deepEqual(addedQuantity(3n, 1n, 24n), { quantity: 4n });
  assert.deepEqual(addedQuantity(3n, 2n, 5n), { quantity: 5n });
  assert.deepEqual(addedQuantity(98n, 1n, 500n), { quantity: 99n });
  assert.deepEqual(addedQuantity(1n, 1n, undefined), { quantity: 2n });
});

test("在庫か上限を超えるときは、入れずに理由を返す", () => {
  const error = (...args: Parameters<typeof addedQuantity>) => { const r = addedQuantity(...args); return "error" in r ? r.error : ""; };
  assert.equal(error(0n, 8n, 5n), "在庫は残り5点です。数量を減らしてください。");
  assert.equal(error(3n, 8n, 5n), "在庫は残り5点です。カートにはもう3点入っているので、入れられるのはあと2点です。");
  assert.equal(error(5n, 1n, 5n), "在庫は残り5点です。カートにはもう5点入っているため、これ以上は入れられません。");
  assert.equal(error(0n, 1n, 0n), "売り切れました。");
  assert.equal(error(99n, 1n, 500n), "1つの商品をカートに入れられるのは99点までです。カートにはもう99点入っているため、これ以上は入れられません。");
});

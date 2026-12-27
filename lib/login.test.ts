import assert from "node:assert/strict";
import { test } from "node:test";
import { linesToMerge, localPath } from "./login.ts";

test("戻り先は、同じ画面の中だけにする", () => {
  assert.equal(localPath("/checkout"), "/checkout");
  assert.equal(localPath("/orders?page=a%2Fb"), "/orders?page=a%2Fb");
  for (const bad of [null, "", "orders", "https://evil.example/", "//evil.example/", "/\\evil.example", "/\t/evil.example", "javascript:alert(1)"]) {
    assert.equal(localPath(bad), "/", String(bad));
  }
});

test("ログイン前のカートは、多い方の数で合わせる", () => {
  const guest = [{ skuId: "a", quantity: 2n }, { skuId: "b", quantity: 1n }, { skuId: "c", quantity: 1n }];
  const member = [{ skuId: "a", quantity: 1n }, { skuId: "b", quantity: 3n }];
  assert.deepEqual(linesToMerge(guest, member), [{ skuId: "a", quantity: 2n }, { skuId: "c", quantity: 1n }]);
});

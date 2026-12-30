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
  const line = (skuId: string, quantity: bigint) => ({ skuId, parts: [{ quantity, answers: [] }] });
  assert.deepEqual(linesToMerge([line("a", 2n), line("b", 1n), line("c", 1n)], [line("a", 1n), line("b", 3n)]), [line("a", 2n), line("c", 1n)]);
});

import assert from "node:assert/strict";
import { test } from "node:test";
import { tokenCache } from "./token.ts";

const now = 1_800_000_000_000;

function counting(expiresAt = now + 600_000) {
  const keys: string[] = [];
  const cache = tokenCache(async (key) => {
    keys.push(key);
    return { token: `${key}-${keys.length}`, expiresAt, extra: undefined };
  });
  return { keys, cache };
}

test("期限の1分前までは使い回し、過ぎたら取り直す", async () => {
  const { keys, cache } = counting();
  await cache.get("a", now);
  assert.equal((await cache.get("a", now + 500_000)).token, "a-1");
  assert.equal((await cache.get("a", now + 545_000)).token, "a-2");
  assert.equal(keys.length, 2);
});

test("同時に呼ばれても、取得は1回にまとめる", async () => {
  const { keys, cache } = counting();
  await Promise.all([cache.get("a", now), cache.get("a", now), cache.get("a", now)]);
  await Promise.all([cache.get("a", now + 545_000), cache.get("a", now + 545_000)]);
  assert.equal(keys.length, 2);
});

test("人ごとに別のトークンを取り、捨てた人だけ取り直す", async () => {
  const { keys, cache } = counting();
  await cache.get("a", now);
  await cache.get("b", now);
  cache.forget("a");
  await cache.get("a", now);
  await cache.get("b", now);
  assert.deepEqual(keys, ["a", "b", "a"]);
});

test("失敗した結果は残さない", async () => {
  let fail = true;
  const cache = tokenCache(async () => {
    if (fail) throw new Error("失敗");
    return { token: "t", expiresAt: now + 600_000, extra: undefined };
  });
  await assert.rejects(cache.get("a", now));
  fail = false;
  assert.equal((await cache.get("a", now)).token, "t");
});

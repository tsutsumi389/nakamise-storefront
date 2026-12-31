import assert from "node:assert/strict";
import { test } from "node:test";
import { remembered } from "./remembered.ts";

test("覚えたものを返し、古くなったら後ろで取り直す", async () => {
  let n = 0;
  const get = remembered(async () => ++n, 0, -1);
  assert.deepEqual(await Promise.all([get(), get()]), [1, 1]); // 同時に取りに行かない
  assert.equal(await get(), 1);
  await new Promise(setImmediate);
  assert.equal(await get(), 2);
});

test("取れなければ、前に取れたものか、最初のものを返す", async (t) => {
  t.mock.method(console, "error", () => {});
  let ok = false;
  const get = remembered(async () => { if (!ok) throw new Error("止まっている"); return "読めた"; }, "最初", -1);
  assert.equal(await get(), "最初");
  ok = true;
  for (let i = 0; i < 2; i++) { await get(); await new Promise(setImmediate); }
  ok = false;
  for (let i = 0; i < 2; i++) { await get(); await new Promise(setImmediate); }
  assert.equal(await get(), "読めた");
});

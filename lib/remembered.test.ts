import assert from "node:assert/strict";
import { test } from "node:test";
import { remembered } from "./remembered.ts";

const start = 1_800_000_000_000;
const done = () => new Promise(setImmediate);

test("少し古ければ返しながら取り直し、古すぎれば取り直すのを待つ", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: start });
  let n = 0;
  const get = remembered("a", async () => ++n, 0, 1000);
  assert.deepEqual(await Promise.all([get(), get()]), [1, 1]); // 同時に取りに行かない
  assert.equal(await get(), 1);
  t.mock.timers.setTime(start + 1001);
  assert.equal(await get(), 1);
  await done();
  assert.equal(await get(), 2);
  t.mock.timers.setTime(start + 10_000);
  assert.equal(await get(), 3);
});

test("別々に読み込まれても、同じ名前なら同じものを返す", async () => {
  let n = 0;
  const [one, two] = [remembered("b", async () => ++n, 0), remembered("b", async () => ++n, 0)];
  assert.deepEqual([await one(), await two()], [1, 1]);
});

test("取れなければ、前に取れたものか、最初のものを返す", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: start });
  t.mock.method(console, "error", () => {});
  let ok = false;
  const get = remembered("c", async () => { if (!ok) throw new Error("止まっている"); return "読めた"; }, "最初", 1000);
  assert.equal(await get(), "最初");
  ok = true;
  t.mock.timers.setTime(start + 10_000);
  assert.equal(await get(), "読めた");
  ok = false;
  t.mock.timers.setTime(start + 20_000);
  assert.equal(await get(), "読めた");
});

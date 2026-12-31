import assert from "node:assert/strict";
import { test } from "node:test";
import { addViewed, countViewed, maxViewed, readViewed } from "./viewed-list.ts";

const id = (n: number) => `00000000-0000-7000-8000-${String(n).padStart(12, "0")}`;

test("見た商品を新しい順に覚え、もう一度見たら先頭に移す", () => {
  const list = [1, 2, 3, 1].reduce((c, n) => addViewed(c, id(n)), "");
  assert.deepEqual(readViewed(list), [id(1), id(3), id(2)]);
});

test("古いものから忘れる", () => {
  const list = readViewed(Array.from({ length: maxViewed + 5 }, (_, n) => n).reduce((c, n) => addViewed(c, id(n)), ""));
  assert.equal(list.length, maxViewed);
  assert.equal(list[0], id(maxViewed + 4));
});

test("書き換えられた値は使わない", () => {
  assert.deepEqual(readViewed(`x.${id(1)}..${id(1)}.<script>`), [id(1)]);
  assert.deepEqual(readViewed(undefined), []);
});

test("続きのページでは、最初のページを開いたときの記録に戻せる", () => {
  const before = [1, 2, 3].reduce((c, n) => addViewed(c, id(n)), "");
  const after = [2, 4, 4, 1].reduce((c, n) => addViewed(c, id(n)), before);
  assert.deepEqual(readViewed(after), [id(1), id(4), id(2), id(3)]);
  assert.deepEqual(readViewed(after, countViewed(before)), [id(3), id(2), id(1)]);
  assert.deepEqual(readViewed(after, 0), []);
  assert.deepEqual(readViewed(addViewed("", id(1)), 99), [id(1)]); // 記録を消した後
});

test("見た回数のない前の形も読める", () => {
  const old = `${id(2)}.${id(1)}`;
  assert.deepEqual(readViewed(addViewed(old, id(3)), countViewed(old)), [id(2), id(1)]);
});

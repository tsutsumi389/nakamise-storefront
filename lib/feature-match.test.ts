import assert from "node:assert/strict";
import { test } from "node:test";
import { matchFeatures } from "./feature-match.ts";

const features = [
  { title: "母の日に贈る、やさしい色のうつわ", lead: "贈り物に選びやすい品を集めました。" },
  { title: "毎日のお茶の時間", lead: "ティータイムの道具と、おやつ。" },
];
const titles = (q: string) => matchFeatures(features, q).map((f) => features.indexOf(f));

test("題と紹介の文から、すべての言葉に合う特集を選ぶ", () => {
  assert.deepEqual(titles("母の日"), [0]);
  assert.deepEqual(titles("母の日の贈り物"), [0]);
  assert.deepEqual(titles("うつわ　贈り物"), [0]);
  assert.deepEqual(titles("てぃーたいむ"), [1]);
  assert.deepEqual(titles("うつわ お茶"), []);
  assert.deepEqual(titles("父の日"), []);
  assert.deepEqual(titles(" "), []);
  assert.deepEqual(titles("の"), []);
});

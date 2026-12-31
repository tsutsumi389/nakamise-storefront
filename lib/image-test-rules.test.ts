import assert from "node:assert/strict";
import { test } from "node:test";
import { ExperimentVariant } from "@nakamise/contracts/analytics/v1/experiment_service";
import { countable, imageOf, photosOf, sameImage, type Trial, trialsOf } from "./image-test-rules.ts";

const now = 1_800_000_000_000;
const tests = (endsAt: number) => [{ id: "t1", productId: "p1", imageUrlA: "a", imageUrlB: "b", endsAt: { $typeName: "google.protobuf.Timestamp" as const, seconds: BigInt(endsAt) / 1000n, nanos: 0 } }];
const trial = (variant: ExperimentVariant): Trial[] => [{ productId: "p1", a: "a", b: "b", visit: { experimentId: "t1", visitorId: "v", variant } }];
const [seesA, seesB] = [trial(ExperimentVariant.A), trial(ExperimentVariant.B)];

test("期間中だけ、番号のあるブラウザーを半分ずつに分ける", () => {
  const b = Array.from({ length: 10_000 }, (_, i) => trialsOf(tests(now + 1000), `x${i}`, now)[0]).filter((t) => t?.visit.variant === ExperimentVariant.B).length;
  assert.ok(Math.abs(b - 5000) < 200, `Bは ${b}`);
  assert.deepEqual(trialsOf(tests(now), "x", now), []);
  assert.deepEqual(trialsOf(tests(now + 1000), undefined, now), []);
});

test("Bの人だけ、その商品の1枚目を入れ替える", () => {
  assert.equal(imageOf(seesA, "p1", "a"), "a");
  assert.equal(imageOf(seesB, "p1", "a"), "b");
  assert.equal(imageOf(seesB, "p2", "a"), "a"); // 同じ写真を使う、ほかの商品
  assert.equal(imageOf(seesB, "p1", "new"), "new"); // 店舗が写真を変えた直後
  assert.equal(sameImage(seesB, "a"), "b");
});

test("商品の画面では、Bを先頭にして、同じ写真を2回出さない", () => {
  assert.deepEqual(photosOf(seesA, "p1", ["a", "b", "c"]), ["a", "b", "c"]);
  assert.deepEqual(photosOf(seesB, "p1", ["a", "c", "b"]), ["b", "a", "c"]);
  assert.deepEqual(photosOf(seesB, "p1", ["a"]), ["b", "a"]);
  assert.deepEqual(photosOf(seesB, "p1", []), []);
});

test("前に開いた商品と、知らないテストは数えない", () => {
  assert.equal(countable(seesB, ["t1", "x"], []).length, 1);
  assert.equal(countable(seesB, ["t1"], ["p1"]).length, 0);
  assert.equal(countable(seesB, ["x"], []).length, 0);
});

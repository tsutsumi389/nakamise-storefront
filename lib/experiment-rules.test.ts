import assert from "node:assert/strict";
import { test } from "node:test";
import { ExperimentTarget, ExperimentVariant } from "@nakamise/contracts/analytics/v1/experiment_service";
import { assign, decide, visitsOf } from "./experiment-rules.ts";

const { A, B } = ExperimentVariant;
const now = 1_800_000_000_000;
const rule = (target: ExperimentTarget, current: ExperimentVariant, experimentId?: string, endsAt = now + 1000) =>
  ({ target, current, ...(experimentId && { running: { $typeName: "nakamise.analytics.v1.RunningExperiment" as const, experimentId, bPercent: 50, endsAt: { $typeName: "google.protobuf.Timestamp" as const, seconds: BigInt(endsAt) / 1000n, nanos: 0 } } }) });
const share = (experimentId: string, percent: number) => Array.from({ length: 10_000 }, (_, i) => assign(`browser-${i}`, experimentId, percent));

test("決めた割合に分け、同じブラウザーには同じほうを見せる", () => {
  for (const percent of [10, 50, 90]) {
    const b = share("e1", percent).filter((v) => v.variant === B).length / 100;
    assert.ok(Math.abs(b - percent) < 2, `${percent}% のはずが ${b}%`);
  }
  assert.deepEqual(assign("x", "e1", 50), assign("x", "e1", 50));
});

test("実験が違えば、番号も振り分けも関係のないものになる", () => {
  const [one, two] = [share("e1", 50), share("e2", 50)];
  const both = one.filter((v, i) => v.variant === B && two[i]?.variant === B).length / 100;
  assert.ok(Math.abs(both - 25) < 2, `両方Bは ${both}%`);
  assert.notEqual(one[0]?.visitorId, two[0]?.visitorId);
  assert.equal(new Set(one.map((v) => v.visitorId)).size, one.length);
  assert.match(one[0]?.visitorId ?? "", /^[0-9a-f]{8}-[0-9a-f]{4}-8[0-9a-f]{3}-8[0-9a-f]{3}-[0-9a-f]{12}$/);
});

test("実験の対象でなければ、いま全員に見せているほうにする", () => {
  const rules = [rule(ExperimentTarget.HOME_SHELVES, B, "e1")];
  assert.deepEqual(decide(rules, "home", undefined, now), { variant: B });
  assert.deepEqual(decide(rules, "home", "x", now + 1000), { variant: B }); // 期間が過ぎた
  assert.equal(decide(rules, "home", "x", now).experiment, "e1");
  assert.deepEqual(decide(rules, "cart", "x", now), { variant: A });
});

test("決まりを読めなければ、最初に決めたほうにする", () => {
  assert.deepEqual(decide([], "search", "x", now), { variant: B });
  assert.deepEqual(decide([], "home", "x", now), { variant: A });
});

test("期間中の実験だけに記録する", () => {
  const rules = [rule(ExperimentTarget.SEARCH_PERSONALIZATION, B), rule(ExperimentTarget.HOME_SHELVES, A, "e1"), rule(ExperimentTarget.CART_SUGGESTIONS, A, "e2", now)];
  assert.deepEqual(visitsOf(rules, "x", now).map((v) => v.experimentId), ["e1"]);
  assert.deepEqual(visitsOf(rules, undefined, now), []);
});

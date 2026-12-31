// 実験（A/Bテスト）で、どちらを見せるかの決め方。ブラウザーの番号だけから決まるので、同じブラウザーには同じほうを見せ続ける。
import { ExperimentTarget, type ExperimentTargetStatus, ExperimentVariant } from "@nakamise/contracts/analytics/v1/experiment_service";
import { createHash } from "node:crypto";

/** 画面のプログラムとやり取りする、場所の名前。first は、決まりを読めないときに見せるほうで、analytics の targets と揃える。 */
export const targets = {
  search: { target: ExperimentTarget.SEARCH_PERSONALIZATION, first: ExperimentVariant.B },
  home: { target: ExperimentTarget.HOME_SHELVES, first: ExperimentVariant.A },
  cart: { target: ExperimentTarget.CART_SUGGESTIONS, first: ExperimentVariant.A },
};
export type TargetName = keyof typeof targets;

export type Visit = { experimentId: string; visitorId: string; variant: ExperimentVariant };
type Rules = Pick<ExperimentTargetStatus, "target" | "current" | "running">[];

const hash = (...parts: string[]) => createHash("sha256").update(parts.join("/")).digest();

/** 実験ごとに違う番号にする。記録した側では、ほかの実験や会員の番号と結び付けられない。 */
function visitorOf(browser: string, experimentId: string) {
  const h = hash("visitor", experimentId, browser).toString("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-8${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

/** 実験ごとに振り分け直す。前の実験でBだった人が、次もBに偏らないようにするため。 */
export function assign(browser: string, experimentId: string, bPercent: number): Visit {
  const n = hash("variant", experimentId, browser).readUInt32BE() / 2 ** 32;
  return { experimentId, visitorId: visitorOf(browser, experimentId), variant: n * 100 < bPercent ? ExperimentVariant.B : ExperimentVariant.A };
}

/** 期間中の実験での、このブラウザーの割り当て。 */
export const visitsOf = (rules: Rules, browser: string | undefined, now: number): (Visit & { target: ExperimentTarget })[] =>
  rules.flatMap(({ target, running: r }) => (browser && r && Number(r.endsAt?.seconds ?? 0n) * 1000 > now ? [{ target, ...assign(browser, r.experimentId, r.bPercent) }] : []));

/** 見せるほうと、実験の対象なら、その実験のID。 */
export function decide(rules: Rules, name: TargetName, browser: string | undefined, now: number): { variant: ExperimentVariant; experiment?: string } {
  const { target, first } = targets[name];
  const visit = visitsOf(rules, browser, now).find((v) => v.target === target);
  if (visit) return { variant: visit.variant, experiment: visit.experimentId };
  return { variant: rules.find((r) => r.target === target)?.current || first };
}

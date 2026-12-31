import "server-only";
import { ExperimentEvent, type ExperimentTargetStatus, ExperimentVariant } from "@nakamise/contracts/analytics/v1/experiment_service";
import { randomUUID } from "node:crypto";
import { after } from "next/server";
import { api } from "./api";
import { decide, type TargetName, visitsOf } from "./experiment-rules";
import { readTrial, setCookie } from "./session";

// 決まりは、どの画面でも同じものを使い、少し古くてもよい。すべての画面で待たないよう、覚えておく。
const freshMs = 15_000;
let known: { rules: ExperimentTargetStatus[]; at: number } | undefined;
let loading: Promise<ExperimentTargetStatus[]> | undefined;

function load() {
  return (loading ??= api().experiments.listExperimentTargets({}, { timeoutMs: 1_000 })
    .then((r) => r.targets, (e: unknown) => {
      // 実験は止まっても、買い物は止めない。前に読めたものを使う。
      console.error(e);
      return known?.rules ?? [];
    })
    .then((rules) => {
      known = { rules, at: Date.now() };
      loading = undefined;
      return rules;
    }));
}

async function getRules() {
  if (!known) return load();
  if (Date.now() - known.at > freshMs) void load();
  return known.rules;
}

/**
 * どちらを見せるかを決める。eligible は、AとBで見えるものが違う人か。対象にならない人には、いま全員に見せているほうを返す。
 * experiment があれば、見せた画面に RecordExperiment を置く。
 */
export async function experimentOn(name: TargetName, eligible: boolean) {
  const { variant, experiment } = decide(await getRules(), name, eligible ? await readTrial() : undefined, Date.now());
  return { b: variant === ExperimentVariant.B, experiment };
}

/** 実験をしている間だけ、このブラウザーを振り分けるための番号を作る。Server Action と Route Handler の中だけで呼べる。 */
export async function joinExperiments() {
  if ((await getRules()).some((r) => r.running) && !(await readTrial())) await setCookie("trial", randomUUID());
}

/** 実験の画面を見たことを残す。画面を作ってから実験が変わっていたら、残さない。 */
export async function recordSeen(experimentId: string) {
  const visits = (await visitsNow()).filter((v) => v.experimentId === experimentId);
  if (visits.length > 0) await api().experiments.recordExperiment({ visits, event: ExperimentEvent.SEEN });
}

/** カートに入れたこと、注文したことを残す。お客さまを待たせないよう、返事をした後に送る。 */
export async function recordOutcome(outcome: "carted" | { orderId: string }) {
  const visits = await visitsNow();
  if (visits.length === 0) return;
  const what = outcome === "carted" ? { event: ExperimentEvent.CARTED } : { event: ExperimentEvent.ORDERED, orderId: outcome.orderId };
  after(() => api().experiments.recordExperiment({ visits, ...what }).catch((e: unknown) => console.error(e)));
}

const visitsNow = async () => visitsOf(await getRules(), await readTrial(), Date.now()).map(({ experimentId, visitorId, variant }) => ({ experimentId, visitorId, variant }));

import "server-only";
import { ExperimentEvent, ExperimentVariant } from "@nakamise/contracts/analytics/v1/experiment_service";
import { randomUUID } from "node:crypto";
import { after } from "next/server";
import { api } from "./api";
import { decide, type TargetName, visitsOf } from "./experiment-rules";
import { countable } from "./image-test-rules";
import { anyImageTest, imageTrials, recordImages } from "./image-tests";
import { remembered } from "./remembered";
import { readTrial, setCookie } from "./session";
import { viewedIds } from "./viewed";

const getRules = remembered("experiments", async () => (await api().experiments.listExperimentTargets({}, { timeoutMs: 1_000 })).targets, []);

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
  if (await readTrial()) return;
  if ((await getRules()).some((r) => r.running) || (await anyImageTest())) await setCookie("trial", randomUUID());
}

/** 実験の画面を見たことを残す。画面を作ってから実験が変わっていたら、残さない。 */
export async function recordSeen(experimentId: string) {
  const visits = (await visitsNow()).filter((v) => v.experimentId === experimentId);
  if (visits.length > 0) await api().experiments.recordExperiment({ visits, event: ExperimentEvent.SEEN });
}

/** 写真のテストをしている商品を、一覧で見たことを残す。 */
export async function recordImagesSeen(testIds: string[]) {
  await recordImages(countable(await imageTrials(), testIds, await viewedIds()), { event: ExperimentEvent.SEEN });
}

/** 写真のテストをしている商品の画面を開いたことを残す。一覧で見ていない人の分は、analytics が数えない。 */
export async function recordOpened(productId: string) {
  await recordImages((await imageTrials()).filter((t) => t.productId === productId), { event: ExperimentEvent.OPENED });
}

/** カートに入れたこと、注文したことを残す。products は、その商品のID。お客さまを待たせないよう、返事をした後に送る。 */
export async function recordOutcome(outcome: { products: string[]; orderId?: string }) {
  const visits = await visitsNow();
  const images = (await imageTrials()).filter((t) => outcome.products.includes(t.productId));
  const { orderId } = outcome;
  const what = orderId ? { event: ExperimentEvent.ORDERED, orderId } : { event: ExperimentEvent.CARTED };
  if (visits.length > 0) after(() => api().experiments.recordExperiment({ visits, ...what }).catch((e: unknown) => console.error(e)));
  if (images.length > 0) after(() => recordImages(images, what).catch((e: unknown) => console.error(e)));
}

const visitsNow = async () => visitsOf(await getRules(), await readTrial(), Date.now()).map(({ experimentId, visitorId, variant }) => ({ experimentId, visitorId, variant }));

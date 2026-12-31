import "server-only";
import { type ExperimentEvent } from "@nakamise/contracts/analytics/v1/experiment_service";
import { cache } from "react";
import { api } from "./api";
import { imageOf, photosOf, sameImage, type Trial, trialsOf } from "./image-test-rules";
import { remembered } from "./remembered";
import { readTrial } from "./session";

const running = remembered("image-tests", async () => (await api().imageTests.listRunningImageTests({}, { timeoutMs: 1_000 })).tests, []);

export const anyImageTest = async () => (await running()).length > 0;

/** このブラウザーの、写真のテストの割り当て。 */
export const imageTrials = cache(async () => trialsOf(await running(), await readTrial(), Date.now()));

/** 商品の一覧の写真を、このブラウザーに見せるほうにする。 */
export async function withShownImages<T extends { productId: string; imageUrl: string }>(products: T[]): Promise<T[]> {
  const trials = await imageTrials();
  return products.map((p) => ({ ...p, imageUrl: imageOf(trials, p.productId, p.imageUrl) }));
}

export const shownPhotos = async (productId: string, urls: string[]) => photosOf(await imageTrials(), productId, urls);

export async function shownCovers<T extends { imageUrls: string[] }>(features: T[]): Promise<T[]> {
  const trials = await imageTrials();
  return features.map((f) => ({ ...f, imageUrls: f.imageUrls.map((u) => sameImage(trials, u)) }));
}

/** 1回に送れる10件ごとに分けて残す。 */
export async function recordImages(trials: Trial[], what: { event: ExperimentEvent; orderId?: string }) {
  for (let i = 0; i < trials.length; i += 10) await api().experiments.recordExperiment({ visits: trials.slice(i, i + 10).map((t) => t.visit), ...what });
}

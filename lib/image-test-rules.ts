// 出店者が行う、商品の1枚目の写真のA/Bテストで、どちらを見せ、何を残すかの決め方。
import { ExperimentVariant } from "@nakamise/contracts/analytics/v1/experiment_service";
import type { ImageTest } from "@nakamise/contracts/catalog/v1/image_test_service";
import { assign, type Visit } from "./experiment-rules.ts";

export type Trial = { productId: string; a: string; b: string; visit: Visit };
type Tests = Pick<ImageTest, "id" | "productId" | "imageUrlA" | "imageUrlB" | "endsAt">[];

/** 期間中のテストでの、このブラウザーの割り当て。いつも半分ずつに分ける。 */
export const trialsOf = (tests: Tests, browser: string | undefined, now: number): Trial[] =>
  tests.flatMap((t) => (browser && Number(t.endsAt?.seconds ?? 0n) * 1000 > now ? [{ productId: t.productId, a: t.imageUrlA, b: t.imageUrlB, visit: assign(browser, t.id, 50) }] : []));

const showsB = (t: Trial) => t.visit.variant === ExperimentVariant.B;

/** 商品の1枚目として見せる写真。 */
export const imageOf = (trials: Trial[], productId: string, url: string): string =>
  trials.find((t) => t.productId === productId && t.a === url && showsB(t))?.b ?? url;

/** 商品の分からない写真（特集の表紙など）を、一覧と揃える。 */
export const sameImage = (trials: Trial[], url: string): string => trials.find((t) => t.a === url && showsB(t))?.b ?? url;

/** 商品の画面に並べる写真。Bの人には、Bを先頭に出す。 */
export function photosOf(trials: Trial[], productId: string, urls: string[]): string[] {
  const first = urls[0] && imageOf(trials, productId, urls[0]);
  return !first || first === urls[0] ? urls : [first, ...urls.filter((u) => u !== first)];
}

/** 見た人に数えるテスト。前に開いた商品は、写真で選んだとは言えないので数えない。 */
export const countable = (trials: Trial[], ids: string[], viewed: string[]): Trial[] =>
  trials.filter((t) => ids.includes(t.visit.experimentId) && !viewed.includes(t.productId));

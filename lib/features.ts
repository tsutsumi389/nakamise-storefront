import "server-only";
import { cache } from "react";
import { api, optional, orUndefined } from "./api";

/** 入口は飾りなので、取れなくても画面は止めない。 */
export const listFeatures = (limit: number) => optional(api().features.listPublicFeatures({ limit }).then((r) => r.features), []);

export const getFeature = cache(async (featureId: string) => (await orUndefined(api().features.getPublicFeature({ featureId })))?.feature);

/** 特集の段ごとに、いまの価格と在庫を付けた商品を返す。買えなくなった商品は除く。 */
export async function getFeaturePage(featureId: string) {
  const feature = await getFeature(featureId);
  if (!feature?.summary) return undefined;
  const productIds = feature.sections.flatMap((s) => s.items.map((i) => i.productId));
  const products = new Map((await api().search.batchGetProducts({ productIds })).products.map((p) => [p.productId, p]));
  const sections = feature.sections.map(({ heading, text, items }) => ({
    heading, text,
    items: items.flatMap(({ productId, comment }) => {
      const product = products.get(productId);
      return product ? [{ product, comment }] : [];
    }),
  })).filter((s) => s.items.length > 0);
  return { summary: feature.summary, sections };
}

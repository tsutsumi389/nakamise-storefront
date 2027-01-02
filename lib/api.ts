import "server-only";
import { Code, ConnectError, createClient, type Interceptor } from "@connectrpc/connect";
import { createConnectTransport } from "@connectrpc/connect-node";
import { ExperimentService } from "@nakamise/contracts/analytics/v1/experiment_service";
import { CatalogService } from "@nakamise/contracts/catalog/v1/catalog_service";
import { FeatureService } from "@nakamise/contracts/catalog/v1/feature_service";
import { ImageTestService } from "@nakamise/contracts/catalog/v1/image_test_service";
import { InventoryService } from "@nakamise/contracts/inventory/v1/inventory_service";
import { PromotionService } from "@nakamise/contracts/promotion/v1/promotion_service";
import { SellerService } from "@nakamise/contracts/seller/v1/seller_service";
import { SearchService } from "@nakamise/contracts/search/v1/search_service";
import { SupportService } from "@nakamise/contracts/support/v1/support_service";
import { cache } from "react";
import { env } from "./env";
import { browsing, guestTokens } from "./identity";
import { withShownImages } from "./image-tests";
import { giftServices, type SearchQuery } from "./search";

const authenticate: Interceptor = (next) => async (req) => {
  req.header.set("Authorization", `Bearer ${(await guestTokens.get(browsing)).token}`);
  try {
    return await next(req);
  } catch (e) {
    if (ConnectError.from(e).code === Code.Unauthenticated) guestTokens.forget(browsing);
    throw e;
  }
};

function clients() {
  const transport = createConnectTransport({ baseUrl: env("API_URL"), httpVersion: "1.1", interceptors: [authenticate], defaultTimeoutMs: 5_000 });
  return {
    catalog: createClient(CatalogService, transport),
    features: createClient(FeatureService, transport),
    imageTests: createClient(ImageTestService, transport),
    experiments: createClient(ExperimentService, transport),
    search: createClient(SearchService, transport),
    support: createClient(SupportService, transport),
    promotion: createClient(PromotionService, transport),
    inventory: createClient(InventoryService, transport),
    seller: createClient(SellerService, transport),
  };
}

let shared: ReturnType<typeof clients> | undefined;
export const api = () => (shared ??= clients());

/** 見つからないときと、IDの形が正しくないときは undefined を返す。 */
export async function orUndefined<T>(p: Promise<T>): Promise<T | undefined> {
  try {
    return await p;
  } catch (e) {
    const { code } = ConnectError.from(e);
    if (code === Code.NotFound || code === Code.InvalidArgument) return undefined;
    throw e;
  }
}

export const getCategories = cache(async () => (await api().catalog.listCategories({})).categories);

/** liked は、おすすめ順をその人に合わせるための商品。先にあるものほど重い。渡さなければ、だれにも同じ順。 */
export async function searchProducts(q: SearchQuery & { shopId?: string; pageSize?: number; liked?: string[] }) {
  const res = await orUndefined(api().search.searchProducts({
    query: q.q, categoryId: q.category, shopId: q.shopId, sort: q.sort, minPriceYen: q.min, maxPriceYen: q.max, inStockOnly: q.stock, minRatingX10: q.rating,
    pageToken: q.page, pageSize: q.pageSize ?? 24, likedProductIds: q.liked, giftServices: giftServices(q),
  }));
  if (!res) return undefined;
  const [products, similarProducts] = await Promise.all([withShownImages(res.products), withShownImages(res.similarProducts)]);
  return { ...res, products, similarProducts };
}

/** 検索欄に入力している途中の候補。 */
export async function suggest(query: string) {
  const r = await api().search.suggestSearch({ query });
  return { ...r, products: await withShownImages(r.products) };
}

/** 本文ではない部分のための取得。失敗しても画面全体は止めず、空にする。 */
export async function optional<T>(p: Promise<T>, empty: T): Promise<T> {
  try {
    return await p;
  } catch (e) {
    console.error(e);
    return empty;
  }
}

export const listRelated = (productId: string) =>
  optional(api().search.listRelatedProducts({ productId, limit: 4 }).then((r) => withShownImages(r.products)), []);

/** いくつかの商品に近い、在庫のある商品。先にある商品ほど重くみる。空なら、よく売れている商品。 */
export const listRecommended = (productIds: string[]) =>
  optional(api().search.listRecommendedProducts({ productIds: productIds.slice(0, 20), limit: 10 }).then((r) => withShownImages(r.products)), []);

/** いま販売している商品を、渡した順で返す。 */
export const listProducts = async (productIds: string[]) =>
  productIds.length > 0 ? optional(api().search.batchGetProducts({ productIds }).then((r) => withShownImages(r.products)), []) : [];

export const listReviews = cache((productId: string, pageToken?: string) =>
  optional(orUndefined(api().support.listReviews({ productId, pageToken, pageSize: 10 })), undefined));

/** 一覧に載っている、モールと shopIds の店舗のクーポン。 */
export const listCoupons = (shopIds: string[]) =>
  optional(api().promotion.listAvailableCoupons({ shopIds: shopIds.slice(0, 50) }).then((r) => r.coupons), []);

// 1つの画面で同じものを何度も取りに行かないよう、要求ごとに覚える。
export const getProduct = cache(async (productId: string) =>
  (await orUndefined(api().catalog.getPublicProduct({ productId })))?.product);

export const getShop = cache(async (shopId: string) =>
  (await orUndefined(api().seller.getPublicShop({ shopId })))?.shop);

export async function getAvailability(skuIds: string[]): Promise<Map<string, bigint>> {
  const res = await api().inventory.batchGetAvailability({ skuIds });
  return new Map(res.availabilities.map((a) => [a.skuId, a.available]));
}

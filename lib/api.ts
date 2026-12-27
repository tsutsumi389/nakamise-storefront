import "server-only";
import { Code, ConnectError, createClient, type Interceptor } from "@connectrpc/connect";
import { createConnectTransport } from "@connectrpc/connect-node";
import { CatalogService } from "@nakamise/contracts/catalog/v1/catalog_service";
import { InventoryService } from "@nakamise/contracts/inventory/v1/inventory_service";
import { SellerService } from "@nakamise/contracts/seller/v1/seller_service";
import { cache } from "react";
import { forgetTokens, guestToken } from "./token";

const authenticate: Interceptor = (next) => async (req) => {
  req.header.set("Authorization", `Bearer ${await guestToken()}`);
  try {
    return await next(req);
  } catch (e) {
    if (ConnectError.from(e).code === Code.Unauthenticated) forgetTokens();
    throw e;
  }
};

function clients() {
  const baseUrl = process.env.API_URL;
  if (!baseUrl) throw new Error("環境変数 API_URL が設定されていません");
  const transport = createConnectTransport({ baseUrl, httpVersion: "1.1", interceptors: [authenticate], defaultTimeoutMs: 5_000 });
  return {
    catalog: createClient(CatalogService, transport),
    inventory: createClient(InventoryService, transport),
    seller: createClient(SellerService, transport),
  };
}

let shared: ReturnType<typeof clients> | undefined;
const api = () => (shared ??= clients());

/** 見つからないときと、IDの形が正しくないときは undefined を返す。 */
async function orUndefined<T>(p: Promise<T>): Promise<T | undefined> {
  try {
    return await p;
  } catch (e) {
    const { code } = ConnectError.from(e);
    if (code === Code.NotFound || code === Code.InvalidArgument) return undefined;
    throw e;
  }
}

export const getCategories = cache(async () => (await api().catalog.listCategories({})).categories);

export async function searchProducts(q: { query?: string; categoryId?: string; shopId?: string; pageToken?: string }) {
  return orUndefined(api().catalog.searchProducts({ ...q, pageSize: 24 }));
}

// 1つの画面で同じものを何度も取りに行かないよう、要求ごとに覚える。
export const getProduct = cache(async (productId: string) =>
  (await orUndefined(api().catalog.getPublicProduct({ productId })))?.product);

export const getShop = cache(async (shopId: string) =>
  (await orUndefined(api().seller.getPublicShop({ shopId })))?.shop);

export async function getAvailability(skuIds: string[]): Promise<Map<string, bigint>> {
  const res = await api().inventory.batchGetAvailability({ skuIds });
  return new Map(res.availabilities.map((a) => [a.skuId, a.available]));
}

import "server-only";
import type { MessageInitShape } from "@bufbuild/protobuf";
import { type CallOptions, Code, ConnectError, createClient } from "@connectrpc/connect";
import { createConnectTransport } from "@connectrpc/connect-node";
import { OrderService, type PlaceOrderRequestSchema } from "@nakamise/contracts/order/v1/order_service";
import { cache } from "react";
import { forgetTokens, visitorToken } from "./token";
import { ensureVisitor, readVisitor } from "./visitor";

function connect() {
  const baseUrl = process.env.API_URL;
  if (!baseUrl) throw new Error("環境変数 API_URL が設定されていません");
  return createClient(OrderService, createConnectTransport({ baseUrl, httpVersion: "1.1", defaultTimeoutMs: 8_000 }));
}

let shared: ReturnType<typeof connect> | undefined;

/** visitor 本人として order を呼ぶ。 */
async function as<T>(visitor: string, call: (c: ReturnType<typeof connect>, o: CallOptions) => Promise<T>, timeoutMs?: number): Promise<T> {
  shared ??= connect();
  const token = await visitorToken(visitor);
  try {
    return await call(shared, { headers: { Authorization: `Bearer ${token}` }, timeoutMs });
  } catch (e) {
    if (ConnectError.from(e).code === Code.Unauthenticated) forgetTokens();
    throw e;
  }
}

// 支払いは決済代行会社の返答を待つため、長めに待つ。
const paymentTimeout = 45_000;

/** カートがなければ undefined。 */
export const getCart = cache(async () => {
  const v = await readVisitor();
  return v ? (await as(v, (c, o) => c.getCart({}, o))).cart : undefined;
});

export async function setCartItem(skuId: string, quantity: bigint) {
  return (await as(await ensureVisitor(), (c, o) => c.setCartItem({ skuId, quantity }, o))).cart;
}

export async function placeOrder(req: MessageInitShape<typeof PlaceOrderRequestSchema>) {
  return as(await ensureVisitor(), (c, o) => c.placeOrder(req, o), paymentTimeout);
}

/** 支払い待ちなら進めてから、注文を返す。見つからないか、本人のものでなければ undefined。 */
export const resumeOrder = cache(async (orderId: string) => {
  const v = await readVisitor();
  if (!v) return undefined;
  try {
    return await as(v, (c, o) => c.resumeOrder({ orderId }, o), paymentTimeout);
  } catch (e) {
    const { code } = ConnectError.from(e);
    if (code === Code.NotFound || code === Code.InvalidArgument) return undefined;
    throw e;
  }
});

export async function listOrders(pageToken?: string) {
  const v = await readVisitor();
  return v ? as(v, (c, o) => c.listOrders({ pageToken }, o)) : undefined;
}

export async function cancelSellerOrder(sellerOrderId: string) {
  return as(await ensureVisitor(), (c, o) => c.cancelSellerOrder({ sellerOrderId }, o));
}

/** お客さまに見せる文。order が返した、直し方の分かる文だけをそのまま使う。 */
export function messageOf(e: unknown): string {
  const err = ConnectError.from(e);
  if (err.code === Code.InvalidArgument || err.code === Code.FailedPrecondition) return err.rawMessage;
  console.error(e);
  return "通信に失敗しました。少し待ってから、もう一度お試しください。";
}

import "server-only";
import type { MessageInitShape } from "@bufbuild/protobuf";
import { type CallOptions, Code, ConnectError, createClient } from "@connectrpc/connect";
import { createConnectTransport } from "@connectrpc/connect-node";
import { OrderService, type PlaceOrderRequestSchema } from "@nakamise/contracts/order/v1/order_service";
import { cache } from "react";
import { env } from "./env";
import { guestTokens, memberTokens } from "./identity";
import { linesToMerge } from "./login";
import { ensureGuest, getMember, readGuest } from "./session";

const connect = () => createClient(OrderService, createConnectTransport({ baseUrl: env("API_URL"), httpVersion: "1.1", defaultTimeoutMs: 8_000 }));

let shared: ReturnType<typeof connect> | undefined;

type Caller = { token: string; forget: () => void };

/** caller として order を呼ぶ。 */
async function as<T>(caller: Caller, call: (c: ReturnType<typeof connect>, o: CallOptions) => Promise<T>, timeoutMs?: number): Promise<T> {
  shared ??= connect();
  try {
    return await call(shared, { headers: { Authorization: `Bearer ${caller.token}` }, timeoutMs });
  } catch (e) {
    if (ConnectError.from(e).code === Code.Unauthenticated) caller.forget();
    throw e;
  }
}

async function guest(id: string): Promise<Caller> {
  return { token: (await guestTokens.get(id)).token, forget: () => guestTokens.forget(id) };
}

async function member(): Promise<Caller | undefined> {
  const m = await getMember();
  return m && { token: m.token, forget: () => memberTokens.forget(m.session) };
}

/** 注文は会員だけができる。画面を開いた後にログインが切れたときは、ここで止まる。 */
async function mustMember(): Promise<Caller> {
  const m = await member();
  if (!m) throw new ConnectError("ログインしていません", Code.Unauthenticated);
  return m;
}

// 支払いは決済代行会社の返答を待つため、長めに待つ。
const paymentTimeout = 45_000;

/** カートがなければ undefined。 */
export const getCart = cache(async () => {
  const id = await readGuest();
  const who = (await member()) ?? (id && (await guest(id)));
  return who ? (await as(who, (c, o) => c.getCart({}, o))).cart : undefined;
});

export async function setCartItem(skuId: string, quantity: bigint) {
  const who = (await member()) ?? (await guest(await ensureGuest()));
  return (await as(who, (c, o) => c.setCartItem({ skuId, quantity }, o))).cart;
}

/** ログイン前のカートの中身を、ログインした会員のカートに移す。 */
export async function moveCart(guestId: string, memberToken: string) {
  const from = await guest(guestId);
  const to = { token: memberToken, forget: () => {} };
  const [old, current] = await Promise.all([from, to].map((who) => as(who, (c, o) => c.getCart({}, o))));
  const lines = (cart: typeof old) => cart?.cart?.shops.flatMap((s) => s.lines) ?? [];
  for (const l of linesToMerge(lines(old), lines(current))) {
    try {
      await as(to, (c, o) => c.setCartItem(l, o));
    } catch (e) {
      // 販売が終わった商品や、カートに入りきらない商品は移さない。
      if (![Code.NotFound, Code.InvalidArgument, Code.FailedPrecondition].includes(ConnectError.from(e).code)) throw e;
    }
  }
}

export async function placeOrder(req: MessageInitShape<typeof PlaceOrderRequestSchema>) {
  return as(await mustMember(), (c, o) => c.placeOrder(req, o), paymentTimeout);
}

/** 支払い待ちなら進めてから、注文を返す。見つからないか、本人のものでなければ undefined。 */
export const resumeOrder = cache(async (orderId: string) => {
  const who = await mustMember();
  try {
    return await as(who, (c, o) => c.resumeOrder({ orderId }, o), paymentTimeout);
  } catch (e) {
    const { code } = ConnectError.from(e);
    if (code === Code.NotFound || code === Code.InvalidArgument) return undefined;
    throw e;
  }
});

export async function listOrders(pageToken?: string) {
  return as(await mustMember(), (c, o) => c.listOrders({ pageToken }, o));
}

export async function cancelSellerOrder(sellerOrderId: string) {
  return as(await mustMember(), (c, o) => c.cancelSellerOrder({ sellerOrderId }, o));
}

/** お客さまに見せる文。order が返した、直し方の分かる文だけをそのまま使う。 */
export function messageOf(e: unknown): string {
  const err = ConnectError.from(e);
  if (err.code === Code.InvalidArgument || err.code === Code.FailedPrecondition) return err.rawMessage;
  if (err.code === Code.Unauthenticated) return "ログインが切れました。もう一度ログインしてください。";
  console.error(e);
  return "通信に失敗しました。少し待ってから、もう一度お試しください。";
}

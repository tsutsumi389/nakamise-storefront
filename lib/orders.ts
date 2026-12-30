import "server-only";
import type { MessageInitShape } from "@bufbuild/protobuf";
import { Code, ConnectError } from "@connectrpc/connect";
import { CartIssue, OrderService, type PlaceOrderRequestSchema, type RequestReturnRequestSchema } from "@nakamise/contracts/order/v1/order_service";
import { cache } from "react";
import { callerOf, guest, member, mustMember } from "./caller";
import { linesToMerge } from "./login";
import { type Part, partsOf, totalOf } from "./options";
import { ensureGuest, readGuest } from "./session";

const as = callerOf(OrderService);

// 支払いは決済代行会社の返答を待つため、長めに待つ。
const paymentTimeout = 45_000;

/** カートがなければ undefined。クーポンとポイントは、会員だけが使える。届け先の都道府県が決まっていなければ、prefecture は空。 */
export const getCart = cache(async (couponCode = "", points = 0n, prefecture = "") => {
  const id = await readGuest();
  const who = (await member()) ?? (id && (await guest(id)));
  return who ? (await as(who, (c, o) => c.getCart({ couponCode, points, prefecture }, o))).cart : undefined;
});

/** カートに入っているこの商品を、選んだことごとに返す。選択肢が変わって注文できないものは、入れ直せるように除く。 */
export async function partsInCart(skuId: string): Promise<Part[]> {
  const line = (await getCart())?.shops.flatMap((s) => s.lines).find((l) => l.skuId === skuId);
  return line && line.issue !== CartIssue.OPTIONS_CHANGED ? partsOf(line) : [];
}

/** 中身を置き換える。空にすると、カートから外れる。 */
export async function setCartItem(skuId: string, parts: Part[]) {
  const who = (await member()) ?? (await guest(await ensureGuest()));
  return (await as(who, (c, o) => c.setCartItem({ skuId, quantity: totalOf(parts), customizations: parts }, o))).cart;
}

/** ログイン前のカートの中身を、ログインした会員のカートに移す。 */
export async function moveCart(guestId: string, memberToken: string) {
  const from = await guest(guestId);
  const to = { token: memberToken, forget: () => {} };
  const [old, current] = await Promise.all([from, to].map((who) => as(who, (c, o) => c.getCart({}, o))));
  const lines = (cart: typeof old) => cart?.cart?.shops.flatMap((s) => s.lines).map((l) => ({ skuId: l.skuId, parts: partsOf(l) })) ?? [];
  for (const l of linesToMerge(lines(old), lines(current))) {
    try {
      await as(to, (c, o) => c.setCartItem({ skuId: l.skuId, quantity: totalOf(l.parts), customizations: l.parts }, o));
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

export async function requestReturn(req: MessageInitShape<typeof RequestReturnRequestSchema>) {
  return as(await mustMember(), (c, o) => c.requestReturn(req, o));
}

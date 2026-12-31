"use server";

import { Code, ConnectError } from "@connectrpc/connect";
import { OrderFailureReason, OrderStatus } from "@nakamise/contracts/order/v1/order_service";
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createAddress, deleteAddress, listAddresses, setDefaultAddress, updateAddress } from "@/lib/addresses";
import { getAvailability } from "@/lib/api";
import { messageOf } from "@/lib/caller";
import { addedQuantity } from "@/lib/cart";
import { type Address, type AddressErrors, addressOf, checkAddress, readAddress, readLines } from "@/lib/checkout";
import { joinExperiments, recordOutcome } from "@/lib/experiments";
import { setFavorite, setFavoriteNotice } from "@/lib/favorites";
import { failureLabel } from "@/lib/order-text";
import { type Answer, changePart, parseAnswers, readAnswers, totalOf } from "@/lib/options";
import * as orders from "@/lib/orders";
import { env } from "@/lib/env";
import { identity, memberTokens } from "@/lib/identity";
import { readCookie, setCookie } from "@/lib/session";
import * as support from "@/lib/support";

const text = (form: FormData, key: string) => String(form.get(key) ?? "");

function quantityOf(form: FormData): bigint {
  const n = text(form, "quantity");
  return /^\d{1,2}$/.test(n) ? BigInt(n) : 1n;
}

export type AddState = {
  added?: string;
  /** 前から入っていた商品に足したときの、合わせた数。 */
  total?: number;
  error?: string;
  /** 入れられなかったときに、入力したままにする答え。 */
  answers?: Answer[];
};

export async function addToCart(_: AddState, form: FormData): Promise<AddState> {
  const sku = text(form, "sku");
  const answers = readAnswers(form);
  const more = quantityOf(form) || 1n;
  let total: number | undefined;
  try {
    const [parts, stock] = await Promise.all([orders.partsInCart(sku), getAvailability([sku])]);
    const inCart = totalOf(parts);
    const next = addedQuantity(inCart, more, stock.get(sku));
    if ("error" in next) return { ...next, answers };
    await orders.setCartItem(sku, changePart(parts, answers, (now) => now + more));
    if (inCart > 0n) total = Number(next.quantity);
  } catch (e) {
    return { error: messageOf(e), answers };
  }
  await recordOutcome({ products: [text(form, "product")] });
  await joinExperiments();
  revalidatePath("/", "layout"); // 上の帯の点数を直す
  return { added: randomUUID(), total };
}

export type CartState = { error?: string };

export async function changeQuantity(_: CartState, form: FormData): Promise<CartState> {
  try {
    const [sku, quantity] = [text(form, "sku"), quantityOf(form)];
    // 選んだことの分だけを変えるときは、残りの分をそのままにする。
    const answers = form.has("answers") ? parseAnswers(text(form, "answers")) : undefined;
    await orders.setCartItem(sku, answers ? changePart(await orders.partsInCart(sku), answers, () => quantity) : [{ quantity, answers: [] }]);
  } catch (e) {
    return { error: messageOf(e) };
  }
  revalidatePath("/", "layout");
  return {};
}

export type CheckoutState = {
  /** 送り直しても二重に注文しないための鍵。支払いが通らなかったら、新しい鍵にする。 */
  key: string;
  /** 選んだ住所帳の届け先。空の文字なら、address に入力した届け先を使う。 */
  addressId?: string;
  address?: Address;
  saveAddress?: boolean;
  card?: string;
  errors?: AddressErrors;
  error?: string;
};

export async function checkout(prev: CheckoutState, form: FormData): Promise<CheckoutState> {
  const addressId = text(form, "addressId");
  const address = readAddress(form);
  const card = text(form, "card");
  const saveAddress = form.has("saveAddress");
  const again = { key: prev.key, addressId, address, saveAddress, card };
  const errors = addressId ? {} : checkAddress(address);
  if (Object.keys(errors).length > 0) return { ...again, errors, error: "届け先を確認してください。" };
  const total = text(form, "total");
  let next: string;
  try {
    const saved = addressId ? (await listAddresses()).find((a) => a.id === addressId)?.content : undefined;
    if (addressId && !saved) return { ...again, addressId: "", error: "選んだ届け先が見つかりません。選び直すか、入力してください。" };
    const shippingAddress = saved ? addressOf(saved) : address;
    const res = await orders.placeOrder({
      lines: readLines(form.get("lines")), expectedTotalYen: /^\d{1,15}$/.test(total) ? BigInt(total) : 0n,
      shippingAddress, paymentMethodToken: card, returnUrl: `${env("PUBLIC_URL")}/orders/return`, idempotencyKey: prev.key,
      couponCode: text(form, "coupon"), points: /^\d{1,9}$/.test(text(form, "points")) ? BigInt(text(form, "points")) : 0n,
    });
    if (!res.order) {
      revalidatePath("/", "layout");
      return { ...again, key: randomUUID(), error: "価格、送料、在庫、クーポン、ポイントのどれかが変わりました。内容を確かめて、もう一度注文してください。" };
    }
    if (res.order.status === OrderStatus.FAILED) {
      const why = failureLabel[res.order.failureReason] ?? failureLabel[OrderFailureReason.UNSPECIFIED];
      return { ...again, key: randomUUID(), error: why };
    }
    await recordOutcome({ products: res.order.sellerOrders.flatMap((s) => s.lines.map((l) => l.productId)), orderId: res.order.id });
    if (!saved && saveAddress) {
      // 住所帳に入らなくても、受け付けた注文はそのまま進める。
      await createAddress(address, false, prev.key).catch((e: unknown) => console.error(e));
    }
    next = res.actionUrl || `/orders/${res.order.id}`;
  } catch (e) {
    return { ...again, error: messageOf(e) };
  }
  revalidatePath("/", "layout");
  redirect(next);
}

export async function cancel(_: CartState, form: FormData): Promise<CartState> {
  try {
    await orders.cancelSellerOrder(text(form, "sellerOrder"));
  } catch (e) {
    return { error: messageOf(e) };
  }
  revalidatePath("/orders", "layout");
  return {};
}

export type ReturnState = {
  /** 送り直しても二重に申し込まないための鍵。 */
  key: string;
  input?: { quantities: Record<string, string>; reason: string; detail: string };
  error?: string;
};

export async function requestReturn(prev: ReturnState, form: FormData): Promise<ReturnState> {
  const quantities = Object.fromEntries([...form.keys()].filter((k) => k.startsWith("quantity-")).map((k) => [k.slice("quantity-".length), text(form, k)]));
  const input = { quantities, reason: text(form, "reason"), detail: text(form, "detail").trim() };
  const lines = Object.entries(quantities).filter(([, n]) => /^[1-9]\d?$/.test(n)).map(([skuId, n]) => ({ skuId, quantity: BigInt(n) }));
  const error = lines.length === 0 ? "返す商品の数を選んでください。" : !input.reason ? "理由を選んでください。" : !input.detail ? "くわしい説明を入力してください。" : undefined;
  if (error) return { key: prev.key, input, error };
  try {
    await orders.requestReturn({ sellerOrderId: text(form, "sellerOrder"), lines, reason: Number(input.reason), detail: input.detail, idempotencyKey: prev.key });
  } catch (e) {
    return { key: prev.key, input, error: messageOf(e) };
  }
  revalidatePath("/orders", "layout");
  return { key: randomUUID() };
}

export type MessageState = {
  /** 送り直しても二重に送らないための鍵。 */
  key: string;
  subject?: string;
  body?: string;
  error?: string;
};

export async function startThread(prev: MessageState, form: FormData): Promise<MessageState> {
  const [subject, body] = [text(form, "subject").trim(), text(form, "body").trim()];
  const again = { key: prev.key, subject, body };
  if (!subject || !body) return { ...again, error: "件名と内容を入力してください。" };
  let id: string | undefined;
  try {
    id = (await support.startThread({ productId: text(form, "product"), orderId: text(form, "order"), sellerOrderId: text(form, "sellerOrder"), subject, body, idempotencyKey: prev.key }))?.id;
  } catch (e) {
    return { ...again, error: messageOf(e) };
  }
  revalidatePath("/messages", "layout");
  redirect(`/messages/${id}`);
}

export async function sendMessage(prev: MessageState, form: FormData): Promise<MessageState> {
  const body = text(form, "body").trim();
  if (!body) return { key: prev.key, error: "内容を入力してください。" };
  try {
    const id = text(form, "thread");
    await (form.has("escalate") ? support.escalateThread(id, body) : support.sendMessage(id, body, prev.key));
  } catch (e) {
    return { key: prev.key, body, error: messageOf(e) };
  }
  revalidatePath("/messages", "layout");
  return { key: randomUUID() };
}

/** 開いたやり取りを、読んだことにする。 */
export async function readThread(id: string) {
  await support.markRead(id).catch((e: unknown) => console.error(e));
  revalidatePath("/", "layout");
}

export type SendState = { done?: boolean; value?: string; body?: string; error?: string };

export async function reportProduct(_: SendState, form: FormData): Promise<SendState> {
  const [value, body] = [text(form, "reason"), text(form, "body").trim()];
  if (!/^[1-9]$/.test(value) || !body) return { value, body, error: "理由を選び、くわしい内容を入力してください。" };
  try {
    await support.reportProduct({ productId: text(form, "product"), reason: Number(value), detail: body });
  } catch (e) {
    return { value, body, error: messageOf(e) };
  }
  return { done: true };
}

export async function postReview(_: SendState, form: FormData): Promise<SendState> {
  const [value, body] = [text(form, "rating"), text(form, "body").trim()];
  if (!/^[1-5]$/.test(value)) return { value, body, error: "星の数を選んでください。" };
  try {
    await support.postReview({ orderId: text(form, "order"), sellerOrderId: text(form, "sellerOrder"), productId: text(form, "product"), rating: Number(value), body });
  } catch (e) {
    return { value, body, error: messageOf(e) };
  }
  revalidatePath("/orders", "layout");
  return { done: true };
}

export type AddressState = { key: string; address?: Address; makeDefault?: boolean; errors?: AddressErrors; error?: string };

export async function saveAddress(prev: AddressState, form: FormData): Promise<AddressState> {
  const address = readAddress(form);
  const id = text(form, "id");
  const again = { key: prev.key, address, makeDefault: form.has("makeDefault") };
  const errors = checkAddress(address);
  if (Object.keys(errors).length > 0) return { ...again, errors };
  try {
    await (id ? updateAddress(id, address) : createAddress(address, again.makeDefault, prev.key));
  } catch (e) {
    return { ...again, error: messageOf(e) };
  }
  revalidatePath("/addresses", "layout");
  redirect("/addresses");
}

export async function changeAddress(_: CartState, form: FormData): Promise<CartState> {
  const change = { default: setDefaultAddress, delete: deleteAddress }[text(form, "do")];
  try {
    await change?.(text(form, "id"));
  } catch (e) {
    return { error: messageOf(e) };
  }
  revalidatePath("/addresses", "layout");
  return {};
}

export async function changeFavorite(_: CartState, form: FormData): Promise<CartState> {
  const id = text(form, "product");
  try {
    await setFavorite(id, text(form, "do") === "add");
  } catch (e) {
    return { error: messageOf(e) };
  }
  revalidatePath("/favorites");
  revalidatePath(`/products/${id}`);
  return {};
}

export async function changeFavoriteNotice(_: CartState, form: FormData): Promise<CartState> {
  try {
    await setFavoriteNotice(text(form, "notice") === "on");
  } catch (e) {
    return { error: messageOf(e) };
  }
  revalidatePath("/favorites");
  return {};
}

/** 最近見た商品の記録を消す。 */
export async function clearViewed() {
  await setCookie("viewed", "");
  revalidatePath("/", "layout");
}

/** ログイン画面の側も終わらせてから、最初の画面に戻る。 */
export async function logout(form: FormData) {
  const sessionToken = await readCookie("session");
  let next = "/";
  if (sessionToken) {
    // everywhere なら、ほかの端末のログインも終わらせる。先に切れていたら、もう一度ログインしてもらう。
    next = await identity().logout({ sessionToken, everywhere: form.has("everywhere") }).then((r) => r.logoutUrl, (e: unknown) => {
      if (ConnectError.from(e).code === Code.Unauthenticated) return "/login";
      throw e;
    });
    memberTokens.forget(sessionToken);
  }
  await setCookie("session", "");
  await setCookie("viewed", ""); // 同じ端末を使う次の人に、見た商品を見せない
  redirect(next);
}

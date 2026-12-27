"use server";

import { OrderFailureReason, OrderStatus } from "@nakamise/contracts/order/v1/order_service";
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createAddress, deleteAddress, listAddresses, setDefaultAddress, updateAddress } from "@/lib/addresses";
import { messageOf } from "@/lib/caller";
import { type Address, type AddressErrors, addressOf, checkAddress, readAddress, readLines } from "@/lib/checkout";
import { failureLabel } from "@/lib/order-text";
import * as orders from "@/lib/orders";
import { env } from "@/lib/env";
import { identity, memberTokens } from "@/lib/identity";
import { readCookie, setCookie } from "@/lib/session";

const text = (form: FormData, key: string) => String(form.get(key) ?? "");

function quantityOf(form: FormData): bigint {
  const n = text(form, "quantity");
  return /^\d{1,2}$/.test(n) ? BigInt(n) : 1n;
}

export type AddState = { added?: string; error?: string };

export async function addToCart(_: AddState, form: FormData): Promise<AddState> {
  try {
    await orders.setCartItem(text(form, "sku"), quantityOf(form));
  } catch (e) {
    return { error: messageOf(e) };
  }
  revalidatePath("/", "layout"); // 上の帯の点数を直す
  return { added: randomUUID() };
}

export type CartState = { error?: string };

export async function changeQuantity(_: CartState, form: FormData): Promise<CartState> {
  try {
    await orders.setCartItem(text(form, "sku"), quantityOf(form));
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
    });
    if (!res.order) {
      revalidatePath("/", "layout");
      return { ...again, key: randomUUID(), error: "価格、送料、在庫のどれかが変わりました。内容を確かめて、もう一度注文してください。" };
    }
    if (res.order.status === OrderStatus.FAILED) {
      const why = failureLabel[res.order.failureReason] ?? failureLabel[OrderFailureReason.UNSPECIFIED];
      return { ...again, key: randomUUID(), error: why };
    }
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

/** ログイン画面の側も終わらせてから、最初の画面に戻る。 */
export async function logout() {
  const sessionToken = await readCookie("session");
  let next = "/";
  if (sessionToken) {
    next = (await identity().logout({ sessionToken })).logoutUrl;
    memberTokens.forget(sessionToken);
  }
  await setCookie("session", "");
  redirect(next);
}

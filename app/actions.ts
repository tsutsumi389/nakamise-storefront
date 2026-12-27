"use server";

import { OrderFailureReason, OrderStatus } from "@nakamise/contracts/order/v1/order_service";
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { type Address, type AddressErrors, checkAddress, readAddress, readLines } from "@/lib/checkout";
import { failureLabel } from "@/lib/order-text";
import { cancelSellerOrder, messageOf, placeOrder, setCartItem } from "@/lib/orders";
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
    await setCartItem(text(form, "sku"), quantityOf(form));
  } catch (e) {
    return { error: messageOf(e) };
  }
  revalidatePath("/", "layout"); // 上の帯の点数を直す
  return { added: randomUUID() };
}

export type CartState = { error?: string };

export async function changeQuantity(_: CartState, form: FormData): Promise<CartState> {
  try {
    await setCartItem(text(form, "sku"), quantityOf(form));
  } catch (e) {
    return { error: messageOf(e) };
  }
  revalidatePath("/", "layout");
  return {};
}

export type CheckoutState = {
  /** 送り直しても二重に注文しないための鍵。支払いが通らなかったら、新しい鍵にする。 */
  key: string;
  address?: Address;
  card?: string;
  errors?: AddressErrors;
  error?: string;
};

export async function checkout(prev: CheckoutState, form: FormData): Promise<CheckoutState> {
  const address = readAddress(form);
  const card = text(form, "card");
  const again = { key: prev.key, address, card };
  const errors = checkAddress(address);
  if (Object.keys(errors).length > 0) return { ...again, errors, error: "届け先を確認してください。" };
  const total = text(form, "total");
  let next: string;
  try {
    const res = await placeOrder({
      lines: readLines(form.get("lines")), expectedTotalYen: /^\d{1,15}$/.test(total) ? BigInt(total) : 0n,
      shippingAddress: address, paymentMethodToken: card, returnUrl: `${env("PUBLIC_URL")}/orders/return`, idempotencyKey: prev.key,
    });
    if (!res.order) {
      revalidatePath("/", "layout");
      return { ...again, key: randomUUID(), error: "価格、送料、在庫のどれかが変わりました。内容を確かめて、もう一度注文してください。" };
    }
    if (res.order.status === OrderStatus.FAILED) {
      const why = failureLabel[res.order.failureReason] ?? failureLabel[OrderFailureReason.UNSPECIFIED];
      return { ...again, key: randomUUID(), error: why };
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
    await cancelSellerOrder(text(form, "sellerOrder"));
  } catch (e) {
    return { error: messageOf(e) };
  }
  revalidatePath("/orders", "layout");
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

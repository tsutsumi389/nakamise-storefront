"use client";

import { useActionState } from "react";
import { changeQuantity } from "@/app/actions";
import { Quantity } from "./add-to-cart";

/** 数量を選ぶとすぐに反映する。0 を送るとカートから外れる。 */
export function CartItemForm({ sku, name, quantity }: { sku: string; name: string; quantity: number }) {
  const [state, action, pending] = useActionState(changeQuantity, {});
  return (
    <div className="item-actions" aria-busy={pending}>
      <form action={action}>
        <input type="hidden" name="sku" value={sku} />
        <Quantity key={quantity} value={quantity} onChange={(form) => form?.requestSubmit()} />
        <noscript><button type="submit" className="link">変更</button></noscript>
      </form>
      <form action={action}>
        <input type="hidden" name="sku" value={sku} />
        <button type="submit" name="quantity" value="0" className="link" disabled={pending} aria-label={`${name}をカートから外す`}>外す</button>
      </form>
      {state.error && <p className="error" role="alert">{state.error}</p>}
    </div>
  );
}

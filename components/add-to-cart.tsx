"use client";

import Link from "next/link";
import { useActionState } from "react";
import { addToCart } from "@/app/actions";

export type SkuChoice = { id: string; name: string; price: string; stock: string; level: "none" | "few" | "many" };

/** 種類と数量を選んでカートに入れる。買える種類がなければ、選べない一覧だけを見せる。 */
export function AddToCart({ skus }: { skus: SkuChoice[] }) {
  const [state, action, pending] = useActionState(addToCart, {});
  const first = skus.find((s) => s.level !== "none")?.id;
  return (
    <form action={action} className="stack">
      <fieldset className="plain">
        <legend>種類と在庫</legend>
        <ul className="skus">
          {skus.map((s) => (
            <li key={s.id}>
              <label>
                <input type="radio" name="sku" value={s.id} defaultChecked={s.id === first} disabled={s.level === "none"} />
                <span>{s.name}</span>
                <span className="price">{s.price}</span>
                <span className="stock" data-level={s.level}>{s.stock}</span>
              </label>
            </li>
          ))}
        </ul>
      </fieldset>
      {first && (
        <div className="buy">
          <Quantity />
          <button type="submit" className="button" disabled={pending}>{pending ? "入れています" : "カートに入れる"}</button>
        </div>
      )}
      <div aria-live="polite">
        {state.error && <p className="notice">{state.error}</p>}
        {state.added && !pending && <p className="done" key={state.added}>カートに入れました。<Link href="/cart">カートを見る</Link></p>}
      </div>
    </form>
  );
}

export function Quantity({ value = 1, onChange }: { value?: number; onChange?: (form: HTMLFormElement | null) => void }) {
  const last = Math.max(10, value);
  return (
    <label className="quantity">
      <span>数量</span>
      <select name="quantity" aria-label="数量" defaultValue={value} onChange={(e) => onChange?.(e.currentTarget.form)}>
        {Array.from({ length: last }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
      </select>
    </label>
  );
}

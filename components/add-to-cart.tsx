"use client";

import Link from "next/link";
import { useActionState, useId } from "react";
import { addToCart } from "@/app/actions";
import { type OptionField, optionField } from "@/lib/options";

export type SkuChoice = { id: string; name: string; price: string; stock: string; level: "none" | "few" | "many" };

/** 種類と数量を選んでカートに入れる。種類が1つなら選ばせない。chosen は、URLで選ばれた種類。検索エンジンが、種類ごとのURLで案内する。 */
export function AddToCart({ product, skus, options, chosen }: { product: string; skus: SkuChoice[]; options: OptionField[]; chosen?: string }) {
  const [state, action, pending] = useActionState(addToCart, {});
  const open = skus.filter((s) => s.level !== "none");
  const first = (open.find((s) => s.id === chosen) ?? open[0])?.id;
  const only = skus.length === 1 ? skus[0] : undefined;
  return (
    <form action={action} className="stack">
      <input type="hidden" name="product" value={product} />
      {only ? (
        <p className="only">
          <input type="hidden" name="sku" value={only.id} />
          {only.name && <span>{only.name}</span>}
          <span className="stock" data-level={only.level}>{only.stock}</span>
        </p>
      ) : <fieldset className="plain">
        <legend>種類を選ぶ</legend>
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
      </fieldset>}
      {first && options.length > 0 && (
        <fieldset className="plain options">
          <legend>贈り物や名入れ</legend>
          {options.map((o) => <Option key={o.name} option={o} value={state.answers?.find((a) => a.option === o.name)?.value ?? ""} />)}
          <p className="sub">1点ずつ違う内容にするときは、分けてカートに入れてください。</p>
        </fieldset>
      )}
      {/* 入れた知らせも、ボタンと一緒に見えるところに留める。 */}
      <div className="act">
        {first ? (
          <div className="buy">
            <Quantity />
            <button type="submit" className="button" disabled={pending}>{pending ? "入れています" : "カートに入れる"}</button>
          </div>
        ) : <p className="notice">いまは売り切れています。お気に入りに入れておくと、入荷したときにメールで知らせます。</p>}
        <div aria-live="polite">
          {state.error && <p className="notice">{state.error}</p>}
          {state.added && !pending && <p className="done added" key={state.added}><span>✓ カートに入れました{state.total && `（合わせて${state.total}点）`}</span><Link href="/cart" className="button">カートを見る</Link></p>}
        </div>
      </div>
    </form>
  );
}

function Option({ option: o, value }: { option: OptionField; value: string }) {
  const id = useId();
  const common = { id, name: optionField(o.name), required: o.required, defaultValue: value, "aria-describedby": `${id}-hint` };
  return (
    <div className="field">
      <label htmlFor={id}>{o.name}</label>
      {!o.text ? (
        <select {...common} key={value}>
          <option value="">{o.required ? "選択する" : "選ばない"}</option>
          {o.choices.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
        </select>
      ) : o.maxLength > 40 ? <textarea {...common} key={value} maxLength={o.maxLength} rows={3} /> : <input {...common} key={value} maxLength={o.maxLength} />}
      <p id={`${id}-hint`} className="sub">{o.hint}</p>
    </div>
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

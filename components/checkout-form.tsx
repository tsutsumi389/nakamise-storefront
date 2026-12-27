"use client";

import { type ReactNode, useActionState, useEffect, useRef } from "react";
import { checkout } from "@/app/actions";
import { type Address, prefectures, testCards } from "@/lib/checkout";

type FieldProps = { name: keyof Address; label: string; hint?: string; autoComplete: string; inputMode?: "numeric" | "tel"; required?: boolean };

const fields: FieldProps[] = [
  { name: "recipientName", label: "お名前", autoComplete: "name", required: true },
  { name: "postalCode", label: "郵便番号", hint: "例: 111-0032", autoComplete: "postal-code", inputMode: "numeric", required: true },
  { name: "prefecture", label: "都道府県", autoComplete: "address-level1", required: true },
  { name: "addressLine1", label: "市区町村と番地", autoComplete: "address-line1", required: true },
  { name: "addressLine2", label: "建物名と部屋番号（なければ空欄）", autoComplete: "address-line2" },
  { name: "phoneNumber", label: "電話番号", hint: "発送の連絡に使います", autoComplete: "tel", inputMode: "tel", required: true },
];

type Props = { firstKey: string; lines: string; total: string; totalLabel: string; children: ReactNode };

/** 届け先と支払い方法を入力し、最終確認の内容を見て注文する。 */
export function CheckoutForm({ firstKey, lines, total, totalLabel, children }: Props) {
  const [state, action, pending] = useActionState(checkout, { key: firstKey });
  const alert = useRef<HTMLParagraphElement>(null);
  useEffect(() => { if (state.error) alert.current?.focus(); }, [state]);
  return (
    <form action={action} className="split" noValidate>
      <input type="hidden" name="lines" value={lines} />
      <input type="hidden" name="total" value={total} />
      <div className="stack">
        {state.error && <p className="notice" role="alert" tabIndex={-1} ref={alert}>{state.error}</p>}
        <fieldset className="panel">
          <legend>届け先</legend>
          <div className="fields">
            {fields.map((f) => {
              const error = state.errors?.[f.name];
              const props = {
                id: f.name, name: f.name, required: f.required, autoComplete: `shipping ${f.autoComplete}`, defaultValue: state.address?.[f.name] ?? "",
                "aria-invalid": error ? true : undefined, "aria-describedby": error || f.hint ? `${f.name}-note` : undefined,
              };
              return (
                <div key={f.name} className={`field ${f.name}`}>
                  <label htmlFor={f.name}>{f.label}</label>
                  {f.name === "prefecture" ? (
                    <select key={state.address?.prefecture} {...props}>
                      <option value="">選択する</option>
                      {prefectures.map((p) => <option key={p}>{p}</option>)}
                    </select>
                  ) : (
                    <input type="text" inputMode={f.inputMode} maxLength={200} {...props} />
                  )}
                  {(error || f.hint) && <p id={`${f.name}-note`} className={error ? "error" : "sub"}>{error ?? f.hint}</p>}
                </div>
              );
            })}
          </div>
        </fieldset>
        <fieldset className="panel">
          <legend>支払い方法</legend>
          <p className="sub">いまはテスト用の決済です。実際の支払いは発生しません。</p>
          <ul className="skus cards">
            {testCards.map((c, i) => (
              <li key={c.token}>
                <label>
                  <input type="radio" name="card" value={c.token} defaultChecked={state.card ? state.card === c.token : i === 0} />
                  <span>{c.name}<small>{c.note}</small></span>
                </label>
              </li>
            ))}
          </ul>
        </fieldset>
        <section className="panel terms" aria-labelledby="terms">
          <h2 id="terms">注文の前に確認してください</h2>
          <dl>
            <div><dt>支払いの時期</dt><dd>注文が確定したときに、全店舗分をまとめて1回で支払います。</dd></div>
            <div><dt>届く時期</dt><dd>店舗ごとに発送します。配送の機能は準備中のため、実際の商品は届きません。</dd></div>
            <div><dt>取り消し</dt><dd>発送の前なら、店舗ごとに注文履歴から取り消せます。その店舗の商品代金と送料を返金します。</dd></div>
          </dl>
        </section>
      </div>
      <aside className="panel side">
        {children}
        <button type="submit" className="button" disabled={pending}>{pending ? "支払いを確認しています" : `${totalLabel}で注文を確定する`}</button>
      </aside>
    </form>
  );
}

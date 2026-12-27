"use client";

import { type ReactNode, useActionState, useEffect, useRef } from "react";
import { checkout } from "@/app/actions";
import { testCards } from "@/lib/checkout";
import { AddressFields } from "./address-fields";

type Props = { firstKey: string; lines: string; total: string; totalLabel: string; addresses: { id: string; name: string; text: string }[]; coupon: string; points: string; discount: ReactNode; children: ReactNode };

/** 届け先と支払い方法を入力し、最終確認の内容を見て注文する。 */
export function CheckoutForm({ firstKey, lines, total, totalLabel, addresses, coupon, points, discount, children }: Props) {
  const [state, action, pending] = useActionState(checkout, { key: firstKey });
  const alert = useRef<HTMLParagraphElement>(null);
  useEffect(() => { if (state.error) alert.current?.focus(); }, [state]);
  return (
    <form action={action} className="split" noValidate>
      <input type="hidden" name="lines" value={lines} />
      <input type="hidden" name="total" value={total} />
      <input type="hidden" name="coupon" value={coupon} />
      <input type="hidden" name="points" value={points} />
      <div className="stack">
        {state.error && <p className="notice" role="alert" tabIndex={-1} ref={alert}>{state.error}</p>}
        <fieldset className="panel">
          <legend>届け先</legend>
          {addresses.length > 0 && (
            <ul className="skus cards">
              {addresses.map((a, i) => (
                <li key={a.id}>
                  <label>
                    <input type="radio" name="addressId" value={a.id} defaultChecked={state.addressId === undefined ? i === 0 : state.addressId === a.id} />
                    <span>{a.name}<small>{a.text}</small></span>
                  </label>
                </li>
              ))}
              <li>
                <label>
                  <input type="radio" name="addressId" value="" defaultChecked={state.addressId === ""} />
                  <span>ほかの届け先を入力する</span>
                </label>
              </li>
            </ul>
          )}
          <div className="new-address">
            <AddressFields value={state.address} errors={state.errors} />
            <label className="check"><input type="checkbox" name="saveAddress" defaultChecked={state.saveAddress ?? true} />次の注文のために保存する</label>
          </div>
        </fieldset>
        {discount}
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
            <div><dt>届く時期</dt><dd>店舗ごとに発送し、発送するとメールで知らせます。いまは試験中のため、実際の商品は届きません。</dd></div>
            <div><dt>取り消し</dt><dd>店舗が発送の準備を始める前なら、店舗ごとに注文履歴から取り消せます。その店舗の商品代金と送料を返金し、使ったポイントを戻します。</dd></div>
            <div><dt>返品</dt><dd>届いてから14日まで、注文履歴から申し込めます。店舗が認めた商品を送り返すと、検品の後に代金を返金します。</dd></div>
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

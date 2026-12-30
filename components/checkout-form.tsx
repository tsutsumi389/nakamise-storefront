"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, type ReactNode, useActionState, useEffect, useRef, useState, useTransition } from "react";
import { checkout } from "@/app/actions";
import { testCards } from "@/lib/checkout";
import { AddressFields } from "./address-fields";

type Props = { firstKey: string; lines: string; total: string; totalLabel: string; to: string; dated: boolean; addresses: { id: string; prefecture: string; name: string; text: string }[]; coupon: string; points: string; discount: ReactNode; children: ReactNode };

/**
 * 届け先と支払い方法を入力し、最終確認の内容を見て注文する。
 * to は、いまの送料の計算に使った都道府県。違う都道府県を選ぶと、URLを変えて計算し直す。
 */
export function CheckoutForm({ firstKey, lines, total, totalLabel, addresses, to, dated, coupon, points, discount, children }: Props) {
  const [state, action, pending] = useActionState(checkout, { key: firstKey });
  const alert = useRef<HTMLParagraphElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const [changed, setChanged] = useState(false);
  const router = useRouter();
  const [moving, move] = useTransition();
  const told = useRef<string>(undefined);
  // 直す欄があれば、そこへ移る。
  useEffect(() => {
    if (state.error) (form.current?.querySelector<HTMLElement>("[data-field][aria-invalid]") ?? alert.current)?.focus();
  }, [state]);
  // 入力したクーポンやポイントが支払う額に入っていないまま、注文を確定させない。
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    const inputs = [...e.currentTarget.querySelectorAll<HTMLInputElement>("[data-applied]")];
    const typed = inputs.map((i) => i.value.trim().toUpperCase()).join();
    const busy = !!e.currentTarget.querySelector("[aria-busy=true]");
    const waiting = typed !== inputs.map((i) => i.dataset.applied).join();
    // 上限を超えたポイントは反映しても入力と合わない。1回知らせたら、同じ入力では止めない。
    if (!busy && (!waiting || told.current === typed)) return setChanged(false);
    e.preventDefault();
    if (busy) return;
    told.current = typed;
    setChanged(true);
    e.currentTarget.querySelector<HTMLButtonElement>("[data-apply]")?.click();
  };
  const onAddress = () => {
    const f = form.current && new FormData(form.current);
    if (!f) return;
    const id = String(f.get("addressId") ?? "");
    const next = addresses.find((a) => a.id === id)?.prefecture ?? String(f.get("prefecture") ?? "");
    if (next === to) return;
    const q = new URLSearchParams(window.location.search);
    q.set("to", next);
    move(() => router.replace(`/checkout?${q}`, { scroll: false }));
  };
  return (
    <form action={action} onSubmit={onSubmit} ref={form} className="split numbered" noValidate>
      <input type="hidden" name="lines" value={lines} />
      <input type="hidden" name="total" value={total} />
      <input type="hidden" name="coupon" value={coupon} />
      <input type="hidden" name="points" value={points} />
      <div className="stack">
        {state.error && <p className="notice" role="alert" tabIndex={-1} ref={alert}>{state.error}</p>}
        <fieldset className="panel" onChange={onAddress} aria-busy={moving}>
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
            <div><dt>届く時期</dt><dd>{dated ? "店舗ごとに、「注文の内容」に書いた日までに発送します。" : "店舗ごとに発送します。日付がある店舗は、その日までに発送します。"}発送するとメールで知らせます。いまは試験中のため、実際の商品は届きません。</dd></div>
            <div><dt>取り消し</dt><dd>店舗が発送の準備を始める前なら、店舗ごとに注文履歴から取り消せます。その店舗の商品代金と送料を返金し、使ったポイントを戻します。</dd></div>
            <div><dt>返品</dt><dd>届いてから14日まで、注文履歴から申し込めます。店舗が認めた商品を送り返すと、検品の後に代金を返金します。</dd></div>
          </dl>
        </section>
      </div>
      <aside className="panel side">
        {children}
        {changed && <p className="notice" role="alert">入力したクーポンとポイントを、支払う額に反映しました。額を確かめて、もう一度押してください。</p>}
        <button type="submit" className="button" disabled={pending || moving}>{pending ? "支払いを確認しています" : moving ? "送料を計算しています" : `${totalLabel}で注文を確定する`}</button>
      </aside>
    </form>
  );
}

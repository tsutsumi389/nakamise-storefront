"use client";

import { useActionState } from "react";
import { requestReturn } from "@/app/actions";
import { type ReturnItem, returnReasons } from "@/lib/order-text";

/** 1店舗の商品の返品を申し込む。 */
export function ReturnForm({ sellerOrder, items, firstKey }: { sellerOrder: string; items: ReturnItem[]; firstKey: string }) {
  const [state, action, pending] = useActionState(requestReturn, { key: firstKey });
  const { quantities = {}, reason = "", detail = "" } = state.input ?? {};
  return (
    <details className="cancel">
      <summary>返品を申し込む</summary>
      <form action={action} className="stack">
        <input type="hidden" name="sellerOrder" value={sellerOrder} />
        <p>店舗が認めた後に、商品を送り返してください。検品が済むと、受け入れた商品の代金を返金します。使ったクーポンとポイントの分は、返す割合に合わせて計算します。送料は、店舗の責任で、この店舗の商品をすべて返すときだけ返金します。</p>
        {items.some((i) => i.personalized) && <p>名入れなど、文字を入れた商品は、自分の都合では返品できません。壊れていたときや、違う商品が届いたときは申し込めます。</p>}
        {items.map((i) => (
          <div className="field" key={i.skuId}>
            <label htmlFor={`return-${i.skuId}`}>{i.name}</label>
            <select id={`return-${i.skuId}`} name={`quantity-${i.skuId}`} key={quantities[i.skuId]} defaultValue={quantities[i.skuId] ?? "0"}>
              <option value="0">返さない</option>
              {Array.from({ length: i.max }, (_, n) => <option key={n} value={n + 1}>{n + 1}点を返す</option>)}
            </select>
          </div>
        ))}
        <div className="field">
          <label htmlFor={`reason-${sellerOrder}`}>理由</label>
          <select id={`reason-${sellerOrder}`} name="reason" key={reason} defaultValue={reason}>
            <option value="">選択する</option>
            {returnReasons.map((r) => <option key={r.value} value={r.value}>{r.text}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor={`detail-${sellerOrder}`}>くわしい説明</label>
          <textarea id={`detail-${sellerOrder}`} name="detail" maxLength={500} rows={3} defaultValue={detail} />
        </div>
        {state.error && <p className="error" role="alert">{state.error}</p>}
        <div><button type="submit" className="button quiet" disabled={pending}>{pending ? "申し込んでいます" : "この内容で申し込む"}</button></div>
      </form>
    </details>
  );
}

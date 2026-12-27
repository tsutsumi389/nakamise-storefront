"use client";

import { useActionState } from "react";
import { postReview } from "@/app/actions";

const words = ["", "とても悪い", "悪い", "ふつう", "良い", "とても良い"];

/** 届いた商品のレビューを書く。書いた後は直せない。 */
export function ReviewForm({ order, sellerOrder, product, name }: { order: string; sellerOrder: string; product: string; name: string }) {
  const [state, action, pending] = useActionState(postReview, {});
  const id = `${sellerOrder}-${product}`;
  return (
    <details className="review">
      <summary>レビューを書く</summary>
      <form action={action} className="stack">
        <input type="hidden" name="order" value={order} />
        <input type="hidden" name="sellerOrder" value={sellerOrder} />
        <input type="hidden" name="product" value={product} />
        <fieldset className="plain rate">
          <legend>{name}の評価</legend>
          {/* 選んだ星から左を塗るため、右から並べる。 */}
          <div>{[5, 4, 3, 2, 1].map((n) => (
            <label key={n}>
              <input type="radio" name="rating" value={n} defaultChecked={state.value === String(n)} />
              <span aria-hidden="true">★</span>
              <span className="hidden">{n}、{words[n]}</span>
            </label>
          ))}</div>
        </fieldset>
        <div className="field">
          <label htmlFor={`body-${id}`}>感想（なくてもかまいません）</label>
          <textarea id={`body-${id}`} name="body" rows={3} maxLength={2000} defaultValue={state.body} />
        </div>
        <p className="sub">商品の画面に、名前を出さずに載せます。書いた後は直せません。</p>
        {state.error && <p className="error" role="alert">{state.error}</p>}
        <div><button type="submit" className="button quiet" disabled={pending}>{pending ? "送っています" : "レビューを送る"}</button></div>
      </form>
    </details>
  );
}

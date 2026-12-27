"use client";

import { useActionState } from "react";
import { cancel } from "@/app/actions";

/** 1店舗の分を取り消す。押し間違えないよう、開いてから確定する。 */
export function CancelForm({ sellerOrder, shopName, refund }: { sellerOrder: string; shopName: string; refund: string }) {
  const [state, action, pending] = useActionState(cancel, {});
  return (
    <details className="cancel">
      <summary>この店舗の注文を取り消す</summary>
      <form action={action}>
        <input type="hidden" name="sellerOrder" value={sellerOrder} />
        <p>{shopName}の分だけを取り消し、{refund}を返金します。元に戻せません。</p>
        <button type="submit" className="button quiet" disabled={pending}>{pending ? "取り消しています" : "取り消して返金を受ける"}</button>
        {state.error && <p className="error" role="alert">{state.error}</p>}
      </form>
    </details>
  );
}

"use client";

import { ReportReason } from "@nakamise/contracts/support/v1/support_service";
import Link from "next/link";
import { useActionState } from "react";
import { reportProduct } from "@/app/actions";

const reasons = [
  { value: ReportReason.DANGEROUS, text: "危険な商品、売ってはいけない商品" },
  { value: ReportReason.COUNTERFEIT, text: "偽物や、権利を侵している疑い" },
  { value: ReportReason.MISLEADING, text: "説明が事実と違う" },
  { value: ReportReason.OTHER, text: "そのほか" },
];

/** 問題のある商品を、運営に知らせる。 */
export function ReportForm({ product }: { product: string }) {
  const [state, action, pending] = useActionState(reportProduct, {});
  if (state.done) {
    return (
      <div className="empty" role="status">
        <h2>知らせを受け付けました</h2>
        <p>運営が内容を確かめます。ご協力ありがとうございます。</p>
        <Link href={`/products/${product}`} className="button">商品に戻る</Link>
      </div>
    );
  }
  return (
    <form action={action} className="panel stack">
      <input type="hidden" name="product" value={product} />
      <p className="sub">運営だけが読みます。店舗には知らせません。注文や配送の相談は、店舗へお問い合わせください。</p>
      <div className="field">
        <label htmlFor="reason">理由</label>
        <select id="reason" name="reason" key={state.value} defaultValue={state.value ?? ""}>
          <option value="">選択する</option>
          {reasons.map((r) => <option key={r.value} value={r.value}>{r.text}</option>)}
        </select>
      </div>
      <div className="field">
        <label htmlFor="body">くわしい内容</label>
        <textarea id="body" name="body" rows={5} maxLength={1000} defaultValue={state.body} />
      </div>
      {state.error && <p className="error" role="alert">{state.error}</p>}
      <div><button type="submit" className="button" disabled={pending}>{pending ? "送っています" : "運営に知らせる"}</button></div>
    </form>
  );
}

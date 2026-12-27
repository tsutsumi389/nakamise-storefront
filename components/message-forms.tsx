"use client";

import { useActionState, useEffect, useRef } from "react";
import { readThread, sendMessage, startThread } from "@/app/actions";

/** 店舗への最初の問い合わせ。 */
export function StartForm({ product, order, sellerOrder, firstKey }: { product: string; order: string; sellerOrder: string; firstKey: string }) {
  const [state, action, pending] = useActionState(startThread, { key: firstKey });
  return (
    <form action={action} className="panel stack">
      <input type="hidden" name="product" value={product} />
      <input type="hidden" name="order" value={order} />
      <input type="hidden" name="sellerOrder" value={sellerOrder} />
      <div className="field">
        <label htmlFor="subject">件名</label>
        <input id="subject" name="subject" maxLength={100} defaultValue={state.subject} />
      </div>
      <div className="field">
        <label htmlFor="body">内容</label>
        <textarea id="body" name="body" rows={6} maxLength={2000} defaultValue={state.body} />
      </div>
      <p className="sub">返事が届くと、メールで知らせます。店舗には、お客さまの名前とメールアドレスを見せません。</p>
      {state.error && <p className="error" role="alert">{state.error}</p>}
      <div><button type="submit" className="button" disabled={pending}>{pending ? "送っています" : "送る"}</button></div>
    </form>
  );
}

/** 続きの連絡。まとまらないときは、同じ欄の内容で運営に相談できる。 */
export function SendForm({ thread, firstKey, canEscalate }: { thread: string; firstKey: string; canEscalate: boolean }) {
  const [state, action, pending] = useActionState(sendMessage, { key: firstKey });
  return (
    <>
      <form action={action} className="stack send">
        <input type="hidden" name="thread" value={thread} />
        <div className="field">
          <label htmlFor="body">返事を書く</label>
          <textarea id="body" name="body" rows={4} maxLength={2000} defaultValue={state.body} />
        </div>
        {state.error && <p className="error" role="alert">{state.error}</p>}
        <div><button type="submit" className="button" disabled={pending}>{pending ? "送っています" : "送る"}</button></div>
      </form>
      {canEscalate && <EscalateForm thread={thread} />}
    </>
  );
}

function EscalateForm({ thread }: { thread: string }) {
  const [state, action, pending] = useActionState(sendMessage, { key: "" });
  return (
    <details className="cancel">
      <summary>店舗との話がまとまらないときは、運営に相談する</summary>
      <form action={action} className="stack">
        <input type="hidden" name="thread" value={thread} />
        <input type="hidden" name="escalate" value="1" />
        <p>運営が、これまでのやり取りを読んで間に入ります。相談の内容は、店舗にも見えます。</p>
        <div className="field">
          <label htmlFor="escalate-body">相談したいこと</label>
          <textarea id="escalate-body" name="body" rows={4} maxLength={2000} defaultValue={state.body} />
        </div>
        {state.error && <p className="error" role="alert">{state.error}</p>}
        <div><button type="submit" className="button quiet" disabled={pending}>{pending ? "送っています" : "運営に相談する"}</button></div>
      </form>
    </details>
  );
}

/** 画面を開いたら、読んだことにする。先読みでは読んだことにしない。at は最後の連絡の時刻。 */
export function MarkRead({ thread, at }: { thread: string; at: string }) {
  const done = useRef("");
  useEffect(() => {
    if (done.current === at) return;
    done.current = at;
    void readThread(thread);
  }, [thread, at]);
  return null;
}

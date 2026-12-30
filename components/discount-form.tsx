"use client";

import { useRouter } from "next/navigation";
import { useRef, useTransition } from "react";

export type CouponChoice = { code: string; name: string; discount: string; condition: string };
type Props = {
  coupons: CouponChoice[];
  code: string; // 入力したコード
  applied: string; // 使えているクーポンの名前
  issue?: string;
  points: string;
  balance: string;
  max: string;
  over?: string;
};

/**
 * クーポンとポイントを選び、支払う額を計算し直す。
 * 注文の入力欄の中に置くので、フォームにはせず、URLを変えて計算する。入力した届け先は消えない。
 */
export function DiscountForm({ coupons, code, applied, issue, points, balance, max, over }: Props) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const couponInput = useRef<HTMLInputElement>(null);
  const pointsInput = useRef<HTMLInputElement>(null);
  const apply = (coupon: string, n: string) => {
    const q = new URLSearchParams(window.location.search); // 届け先は残す
    q.delete("coupon");
    q.delete("points");
    if (coupon.trim()) q.set("coupon", coupon.trim());
    const digits = n.normalize("NFKC").replace(/\D/g, "").replace(/^0+/, "").slice(0, 9);
    if (digits) q.set("points", digits);
    start(() => router.replace(q.size > 0 ? `/checkout?${q}` : "/checkout", { scroll: false }));
  };
  const both = () => apply(couponInput.current?.value ?? "", pointsInput.current?.value ?? "");
  // この欄で Enter を押しても、注文を確定しない。
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
    e.preventDefault();
    both();
  };
  const typed = () => pointsInput.current?.value ?? "";
  return (
    <fieldset className="panel discount" aria-busy={pending}>
      <legend>クーポンとポイント</legend>
      {coupons.length > 0 && (
        <ul className="coupons">
          {coupons.map((c) => {
            const on = !!applied && c.code === code;
            return (
              <li key={c.code} data-on={on || undefined}>
                <span><strong>{c.discount}</strong>{c.name}<small>{c.condition}</small></span>
                <button type="button" className="button quiet" disabled={pending} aria-pressed={on} onClick={() => apply(on ? "" : c.code, typed())}>{on ? "やめる" : "使う"}</button>
              </li>
            );
          })}
        </ul>
      )}
      <div className="field">
        <label htmlFor="coupon">クーポンのコード</label>
        <input id="coupon" ref={couponInput} key={`c${code}`} defaultValue={code} data-applied={code} maxLength={20} autoComplete="off" autoCapitalize="characters" onKeyDown={onKeyDown} aria-invalid={!!issue || undefined} aria-describedby={issue ? "coupon-issue" : undefined} />
        {issue && <p className="error" id="coupon-issue" role="alert">{issue}</p>}
      </div>
      <div className="field">
        <label htmlFor="points">使うポイント</label>
        <p className="sub">{balance}持っています。1ポイントを1円として使えます。</p>
        <span className="range">
          <input id="points" ref={pointsInput} key={`p${points}`} defaultValue={points} data-applied={points} inputMode="numeric" autoComplete="off" onKeyDown={onKeyDown} />
          {max !== "0" && <button type="button" className="link" disabled={pending} onClick={() => apply(couponInput.current?.value ?? "", max)}>すべて使う</button>}
        </span>
        {over && <p className="error" role="alert">{over}</p>}
      </div>
      <div><button type="button" className="button quiet" data-apply disabled={pending} onClick={both}>{pending ? "計算しています" : "支払う額に反映する"}</button></div>
      <p className="hidden" role="status">{pending ? "" : applied ? `${applied}を使っています` : ""}</p>
    </fieldset>
  );
}

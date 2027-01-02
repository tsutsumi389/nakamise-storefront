import type { Metadata } from "next";
import Link from "next/link";
import { AccountNav } from "@/components/account-nav";
import { LoginGate } from "@/components/login-gate";
import { pointKindLabel } from "@/lib/coupon-text";
import { points } from "@/lib/format";
import { dayLabel } from "@/lib/order-text";
import { getPoints, listPointEntries } from "@/lib/points";
import { unlisted } from "@/lib/seo";
import { getMember } from "@/lib/session";

export const metadata: Metadata = { title: "ポイント", ...unlisted };

export default async function PointsPage({ searchParams }: PageProps<"/points">) {
  if (!(await getMember())) return <LoginGate title="ログインしてポイントを見る" next="/points" />;
  const { page } = await searchParams;
  const [now, list] = await Promise.all([getPoints(), listPointEntries(typeof page === "string" ? page : undefined)]);
  return (
    <div className="narrow">
      <AccountNav current="/points" />
      <div className="head"><h1>ポイント</h1></div>
      <div className="panel balance">
        <p className="sub">いま使えるポイント</p>
        <p className="big price">{points(now.balance)}</p>
        {now.expiringPoints > 0n && <p className="sub">{points(now.expiringPoints)}は、{dayLabel(now.expiresAt?.seconds)}に期限が切れます。</p>}
        <p className="sub">カードで支払った額の100円ごとに、1ポイントもらえます。配達から14日たつと増え、1年使えます。注文手続きで、1ポイントを1円として使えます。</p>
      </div>
      <section>
        <div className="head"><h2>増減の記録</h2></div>
        {list.entries.length === 0 && <p className="sub">まだありません。</p>}
        <ul className="ledger">
          {list.entries.map((e) => (
            <li key={e.id}>
              <span>{pointKindLabel[e.kind]}<span className="sub">{dayLabel(e.occurredAt?.seconds)}{e.orderId && <>　<Link href={`/orders/${e.orderId}`}>注文を見る</Link></>}</span></span>
              <span className="price" data-up={e.points > 0n || undefined}>{e.points > 0n && "+"}{points(e.points)}</span>
            </li>
          ))}
        </ul>
        {list.nextPageToken && <nav className="pages" aria-label="ページ"><Link className="button" href={`/points?page=${list.nextPageToken}`}>次のページ</Link></nav>}
      </section>
    </div>
  );
}

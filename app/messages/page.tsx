import type { Metadata } from "next";
import Link from "next/link";
import { AccountNav } from "@/components/account-nav";
import { LoginGate } from "@/components/login-gate";
import { dateLabel } from "@/lib/order-text";
import { unlisted } from "@/lib/seo";
import { getMember } from "@/lib/session";
import { listThreads } from "@/lib/support";
import { threadStatusLabel, topicLabel } from "@/lib/thread-text";

export const metadata: Metadata = { title: "メッセージ", ...unlisted };

export default async function MessagesPage({ searchParams }: PageProps<"/messages">) {
  if (!(await getMember())) return <LoginGate title="ログインしてメッセージを見る" next="/messages" />;
  const { page } = await searchParams;
  const res = await listThreads(typeof page === "string" ? page : undefined);
  if (res.threads.length === 0) {
    return (
      <><AccountNav current="/messages" />
      <div className="empty">
        <h1>メッセージはまだありません</h1>
        <p>商品や注文の画面から、店舗に質問できます。</p>
        <Link href="/orders" className="button">注文履歴を見る</Link>
      </div></>
    );
  }
  return (
    <div className="narrow">
      <AccountNav current="/messages" />
      <div className="head"><h1>メッセージ</h1></div>
      <ul className="threads">
        {res.threads.map((t) => (
          <li key={t.id}>
            <Link href={`/messages/${t.id}`} data-unread={t.unread || undefined}>
              <span className="sub">{t.shopName}　{dateLabel(t.lastMessageAt?.seconds)}</span>
              <strong>{t.subject}{t.unread && <span className="new">新着</span>}</strong>
              <span className="sub">{topicLabel(t)}{threadStatusLabel[t.status] && `　${threadStatusLabel[t.status]}`}</span>
            </Link>
          </li>
        ))}
      </ul>
      {res.nextPageToken && <nav className="pages" aria-label="ページ"><Link className="button" href={`/messages?page=${res.nextPageToken}`}>次のページ</Link></nav>}
    </div>
  );
}

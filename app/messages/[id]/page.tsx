import { Party, ThreadStatus } from "@nakamise/contracts/support/v1/support_service";
import type { Metadata } from "next";
import { randomUUID } from "node:crypto";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LoginGate } from "@/components/login-gate";
import { MarkRead, SendForm } from "@/components/message-forms";
import { dateLabel } from "@/lib/order-text";
import { unlisted } from "@/lib/seo";
import { getMember } from "@/lib/session";
import { getThread } from "@/lib/support";
import { senderLabel, threadStatusLabel, topicLabel } from "@/lib/thread-text";

export const metadata: Metadata = { title: "メッセージ", ...unlisted };

export default async function ThreadPage({ params }: PageProps<"/messages/[id]">) {
  const { id } = await params;
  if (!(await getMember())) return <LoginGate title="ログインしてメッセージを見る" next={`/messages/${id}`} />;
  const res = await getThread(id);
  if (!res?.thread) notFound();
  const { thread: t, messages } = res;
  const about = t.productId ? `/products/${t.productId}` : t.orderId && `/orders/${t.orderId}`;
  return (
    <div className="narrow">
      {t.unread && <MarkRead thread={id} at={String(t.lastMessageAt?.seconds)} />}
      <nav className="crumbs" aria-label="いまの場所"><Link href="/messages">メッセージ</Link></nav>
      <div className="head">
        <div>
          <h1>{t.subject}</h1>
          <p className="sub"><Link href={`/shops/${t.shopId}`}>{t.shopName}</Link>　{about ? <Link href={about}>{topicLabel(t)}</Link> : topicLabel(t)}</p>
        </div>
        {threadStatusLabel[t.status] && <span className="state">{threadStatusLabel[t.status]}</span>}
      </div>
      <ol className="talk">
        {messages.map((m) => (
          <li key={m.id} data-mine={m.sender === Party.BUYER || undefined} data-staff={m.sender === Party.STAFF || undefined}>
            <p className="sub">{senderLabel(m.sender, t.shopName)}　{dateLabel(m.sentAt?.seconds)}</p>
            <p className="text">{m.body}</p>
          </li>
        ))}
      </ol>
      <SendForm thread={id} firstKey={randomUUID()} canEscalate={t.status !== ThreadStatus.ESCALATED} />
    </div>
  );
}

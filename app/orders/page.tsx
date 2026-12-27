import { OrderStatus } from "@nakamise/contracts/order/v1/order_service";
import type { Metadata } from "next";
import Link from "next/link";
import { LoginGate } from "@/components/login-gate";
import { ProductImage } from "@/components/product-image";
import { yen } from "@/lib/format";
import { dateLabel, sellerOrderLabel } from "@/lib/order-text";
import { listOrders } from "@/lib/orders";
import { getMember } from "@/lib/session";

export const metadata: Metadata = { title: "注文履歴" };

export default async function OrdersPage({ searchParams }: PageProps<"/orders">) {
  if (!(await getMember())) return <LoginGate title="ログインして注文を見る" next="/orders" />;
  const { page } = await searchParams;
  const res = await listOrders(typeof page === "string" ? page : undefined);
  if (res.orders.length === 0) {
    return (
      <div className="empty">
        <h1>注文はまだありません</h1>
        <p>注文すると、ここに並びます。</p>
        <Link href="/" className="button">商品を探す</Link>
      </div>
    );
  }
  return (
    <>
      <div className="head"><h1>注文履歴</h1><Link href="/addresses" className="button quiet">届け先を管理する</Link></div>
      <ul className="history">
        {res.orders.map((o) => (
          <li key={o.id}>
            <Link href={`/orders/${o.id}`} className="panel">
              <span className="thumbs">
                {o.sellerOrders.flatMap((s) => s.lines).slice(0, 4).map((l) => <ProductImage key={l.skuId} src={l.imageUrl || undefined} alt={l.productName} />)}
              </span>
              <span>
                <span className="sub">{dateLabel(o.placedAt?.seconds)}　{o.number}</span>
                {o.status === OrderStatus.AWAITING_PAYMENT ? <span>支払いの確認中</span> : o.sellerOrders.map((s) => <span key={s.id}>{s.shopName}: {sellerOrderLabel(s)}</span>)}
              </span>
              <span className="price">{yen(o.totalYen)}</span>
            </Link>
          </li>
        ))}
      </ul>
      {res.nextPageToken && <nav className="pages" aria-label="ページ"><Link className="button" href={`/orders?page=${res.nextPageToken}`}>次のページ</Link></nav>}
    </>
  );
}

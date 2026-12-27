import { OrderStatus, SellerOrderStatus } from "@nakamise/contracts/order/v1/order_service";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AutoRefresh } from "@/components/auto-refresh";
import { CancelForm } from "@/components/cancel-form";
import { LoginGate } from "@/components/login-gate";
import { ProductImage } from "@/components/product-image";
import { Totals } from "@/components/totals";
import { yen } from "@/lib/format";
import { dateLabel, failureLabel, isPending, refundLabel, sellerOrderLabel } from "@/lib/order-text";
import { resumeOrder } from "@/lib/orders";
import { getMember } from "@/lib/session";

export const metadata: Metadata = { title: "注文の内容" };

export default async function OrderPage({ params }: PageProps<"/orders/[id]">) {
  const { id } = await params;
  if (!(await getMember())) return <LoginGate title="ログインして注文を見る" next={`/orders/${id}`} />;
  const res = await resumeOrder(id);
  if (!res?.order) notFound();
  const { order, actionUrl } = res;

  if (order.status === OrderStatus.FAILED) {
    return (
      <div className="empty">
        <h1>注文は成立しませんでした</h1>
        <p>{failureLabel[order.failureReason]} 商品はカートに残っています。</p>
        <Link href="/cart" className="button">カートに戻る</Link>
      </div>
    );
  }
  if (order.status === OrderStatus.AWAITING_PAYMENT) {
    return (
      <div className="empty">
        <AutoRefresh />
        <h1>{actionUrl ? "本人認証が終わっていません" : "支払いを確認しています"}</h1>
        <p>{actionUrl ? "カード会社の画面で認証すると、注文が確定します。15分を過ぎると、注文は取り消されます。" : "結果が分かると、この画面が変わります。もう一度注文する必要はありません。"}</p>
        {actionUrl && <a href={actionUrl} className="button">本人認証へ進む</a>}
      </div>
    );
  }

  const address = order.shippingAddress;
  return (
    <>
      {isPending(order) && <AutoRefresh />}
      <nav className="crumbs" aria-label="いまの場所"><Link href="/orders">注文履歴</Link></nav>
      <div className="head">
        <h1>{order.sellerOrders.every((s) => s.status === SellerOrderStatus.CANCELED) ? "注文を取り消しました" : "注文を受け付けました"}</h1>
        <p className="sub">注文番号 {order.number}　{dateLabel(order.placedAt?.seconds)}</p>
      </div>
      <div className="split">
        <div className="stack">
          {order.sellerOrders.map((s) => {
            const refund = refundLabel(s, yen);
            return (
              <section key={s.id} className="panel" aria-labelledby={`order-${s.id}`}>
                <div className="head">
                  <h2 id={`order-${s.id}`}><Link href={`/shops/${s.shopId}`}>{s.shopName}</Link></h2>
                  <span className="state" data-canceled={s.status === SellerOrderStatus.CANCELED || undefined}>{sellerOrderLabel(s)}</span>
                </div>
                {s.cancelReason && <p className="sub">理由: {s.cancelReason}</p>}
                {refund && <p className="done">{refund}</p>}
                <ul className="items">
                  {s.lines.map((l) => (
                    <li key={l.skuId}>
                      <ProductImage src={l.imageUrl || undefined} alt={l.productName} />
                      <div>
                        <Link href={`/products/${l.productId}`}>{l.productName}</Link>
                        <p className="sub">{l.skuName && `${l.skuName}　`}{String(l.quantity)}点</p>
                      </div>
                      <p className="price">{yen(l.amountYen)}</p>
                    </li>
                  ))}
                </ul>
                {s.status === SellerOrderStatus.CONFIRMED && <CancelForm sellerOrder={s.id} shopName={s.shopName} refund={yen(s.totalYen)} />}
              </section>
            );
          })}
        </div>
        <aside className="panel side">
          <h2>支払い</h2>
          <Totals shops={order.sellerOrders} total={order.totalYen} />
          {address && (
            <div>
              <h2>届け先</h2>
              <p className="text">
                {`〒${address.postalCode.slice(0, 3)}-${address.postalCode.slice(3)}\n${address.prefecture}${address.addressLine1}${address.addressLine2 && `\n${address.addressLine2}`}\n${address.recipientName} 様`}
              </p>
            </div>
          )}
        </aside>
      </div>
    </>
  );
}

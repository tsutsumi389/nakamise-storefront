import { OrderStatus, ReturnStatus, SellerOrderStatus } from "@nakamise/contracts/order/v1/order_service";
import type { Metadata } from "next";
import { randomUUID } from "node:crypto";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AddressText } from "@/components/address-text";
import { AutoRefresh } from "@/components/auto-refresh";
import { CancelForm } from "@/components/cancel-form";
import { Customizations } from "@/components/customizations";
import { TruckIcon } from "@/components/icons";
import { LoginGate } from "@/components/login-gate";
import { ProductImage } from "@/components/product-image";
import { Progress } from "@/components/progress";
import { ReturnForm } from "@/components/return-form";
import { Totals } from "@/components/totals";
import { ReviewForm } from "@/components/review-form";
import { Stars } from "@/components/stars";
import { RecommendedShelf } from "@/components/suggestions";
import { Steps } from "@/components/steps";
import { dateOnlyLabel, points, yen } from "@/lib/format";
import { chargedYen, dateLabel, failureLabel, isPending, refundLabel, returnItems, returnLabel, sellerOrderLabel } from "@/lib/order-text";
import { resumeOrder } from "@/lib/orders";
import { unlisted } from "@/lib/seo";
import { getMember } from "@/lib/session";
import { listMyReviews } from "@/lib/support";

export const metadata: Metadata = { title: "注文の内容", ...unlisted };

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

  const delivered = order.sellerOrders.filter((s) => s.status === SellerOrderStatus.DELIVERED).map((s) => s.id);
  const reviews = delivered.length > 0 ? await listMyReviews(delivered) : undefined;
  const sum = (pick: (s: (typeof order.sellerOrders)[number]) => bigint) => order.sellerOrders.reduce((n, s) => n + pick(s), 0n);
  const address = order.shippingAddress;
  const all = (...statuses: SellerOrderStatus[]) => order.sellerOrders.every((s) => statuses.includes(s.status));
  // どの店舗もまだ動いていない間だけ、注文の直後の画面として見せる。
  const fresh = all(SellerOrderStatus.CONFIRMED);
  const title = all(SellerOrderStatus.CANCELED) ? "注文を取り消しました" : fresh ? "注文を受け付けました" : "注文の内容";
  return (
    <>
      {isPending(order) && <AutoRefresh />}
      {fresh ? <Steps now={2} /> : <nav className="crumbs" aria-label="いまの場所"><Link href="/orders">注文履歴</Link></nav>}
      <div className="head">
        <h1>{title}</h1>
        <p className="sub">注文番号 {order.number}　{dateLabel(order.placedAt?.seconds)}</p>
      </div>
      {fresh && (
        <div className="done added">
          <span>ありがとうございます。店舗ごとに発送し、発送したらメールで知らせます。</span>
          <Link href="/" className="button quiet">買い物を続ける</Link>
        </div>
      )}
      <div className="split">
        <div className="stack">
          {order.sellerOrders.map((s) => {
            const refund = refundLabel(s, yen);
            const d = s.delivery;
            return (
              <section key={s.id} className="panel" aria-labelledby={`order-${s.id}`}>
                <div className="head">
                  <h2 id={`order-${s.id}`}><Link href={`/shops/${s.shopId}`}>{s.shopName}</Link></h2>
                  <span className="state" data-canceled={s.status === SellerOrderStatus.CANCELED || undefined}>{sellerOrderLabel(s)}</span>
                </div>
                <Progress order={s} />
                {s.cancelReason && <p className="sub">理由: {s.cancelReason}</p>}
                {refund && <p className="done">{refund}</p>}
                {s.shipBy && [SellerOrderStatus.CONFIRMED, SellerOrderStatus.PREPARING].includes(s.status) && <p className="until"><TruckIcon /><span><strong>{dateOnlyLabel(s.shipBy)}</strong>までに発送します。</span></p>}
                {d && (
                  <dl className="tracking">
                    <div><dt>発送</dt><dd>{dateLabel(d.shippedAt?.seconds)}</dd></div>
                    <div><dt>運送会社</dt><dd>{d.carrierName}</dd></div>
                    <div><dt>送り状の番号</dt><dd>{d.trackingUrl ? <a href={d.trackingUrl} target="_blank" rel="noreferrer">{d.trackingNumber}で荷物を追跡する</a> : d.trackingNumber || "追跡なし"}</dd></div>
                    {d.deliveredAt && <div><dt>お届け</dt><dd>{dateLabel(d.deliveredAt.seconds)}</dd></div>}
                  </dl>
                )}
                {s.returns.map((r) => (
                  <div key={r.id} className="done">
                    <p>{returnLabel(r, yen)}</p>
                    {r.status === ReturnStatus.APPROVED && <p className="sub">送り先は、<Link href={`/shops/${s.shopId}#seller`}>店舗の住所</Link>です。</p>}
                    {r.shopNote && <p className="sub">店舗からの連絡: {r.shopNote}</p>}
                  </div>
                ))}
                <ul className="items">
                  {s.lines.map((l, i) => (
                    <li key={l.skuId}>
                      <ProductImage src={l.imageUrl || undefined} alt={l.productName} />
                      <div>
                        <Link href={`/products/${l.productId}`}>{l.productName}</Link>
                        <p className="sub">{l.skuName && `${l.skuName}　`}{String(l.quantity)}点</p>
                        <Customizations line={l} />
                      </div>
                      <p className="price">{yen(l.amountYen)}</p>
                      {reviews && delivered.includes(s.id) && s.lines.findIndex((o) => o.productId === l.productId) === i && (
                        reviews.has(`${s.id}/${l.productId}`)
                          ? <p className="sub review">あなたのレビュー <Stars ratingX10={reviews.get(`${s.id}/${l.productId}`)!.rating * 10} /></p>
                          : <ReviewForm order={order.id} sellerOrder={s.id} product={l.productId} name={l.productName} />
                      )}
                    </li>
                  ))}
                </ul>
                <div className="row after">
                  <Link href={`/messages/new?order=${order.id}&shop=${s.id}`} className="button quiet small">店舗に問い合わせる</Link>
                  {d && <Link href={`/orders/${order.id}/invoices/${s.id}`} className="button quiet small">請求書を見る</Link>}
                </div>
                {s.cancelable && <CancelForm sellerOrder={s.id} shopName={s.shopName} refund={`${s.points > 0n ? `${points(s.points)}を戻し、` : ""}${yen(chargedYen(s))}`} />}
                {s.status === SellerOrderStatus.PREPARING && <p className="sub after">発送の準備が始まったため、取り消せません。届いた後に、返品を申し込めます。</p>}
                {s.returnable && <ReturnForm sellerOrder={s.id} items={returnItems(s)} firstKey={randomUUID()} />}
              </section>
            );
          })}
        </div>
        <aside className="panel side">
          <h2>支払い</h2>
          <Totals shops={order.sellerOrders} mallDiscount={sum((s) => s.mallDiscountYen)} used={sum((s) => s.points)} couponName={order.couponName} total={order.totalYen} />
          {address && (
            <div>
              <h2>届け先</h2>
              <AddressText address={address} />
            </div>
          )}
        </aside>
      </div>
      {fresh && <Suspense><RecommendedShelf title="次の買い物に" products={order.sellerOrders.flatMap((s) => s.lines.map((l) => l.productId))} /></Suspense>}
    </>
  );
}

import { TaxCategory } from "@nakamise/contracts/catalog/v1/catalog_service";
import type { TaxSummary } from "@nakamise/contracts/order/v1/order_service";
import type { Metadata } from "next";
import Link from "next/link";
import { LoginGate } from "@/components/login-gate";
import { PrintButton } from "@/components/print-button";
import { yen } from "@/lib/format";
import { getInvoice } from "@/lib/invoices";
import { dayLabel } from "@/lib/order-text";
import { resumeOrder } from "@/lib/orders";
import { unlisted } from "@/lib/seo";
import { getMember } from "@/lib/session";

export const metadata: Metadata = { title: "請求書", ...unlisted };

const Taxes = ({ taxes }: { taxes: TaxSummary[] }) => taxes.map((t) => (
  <div key={t.taxCategory}>
    <dt>{t.rateBps / 100}%対象</dt><dd>{yen(t.taxableYen)}</dd>
    <dt className="sub">うち消費税</dt><dd className="sub">{yen(t.taxYen)}</dd>
  </div>
));

export default async function InvoicePage({ params }: PageProps<"/orders/[id]/invoices/[sellerOrder]">) {
  const { id, sellerOrder } = await params;
  if (!(await getMember())) return <LoginGate title="ログインして請求書を見る" next={`/orders/${id}/invoices/${sellerOrder}`} />;
  const [invoice, order] = await Promise.all([getInvoice(sellerOrder), resumeOrder(id)]);
  const back = <nav className="crumbs" aria-label="いまの場所"><Link href="/orders">注文履歴</Link><Link href={`/orders/${id}`}>注文の内容</Link></nav>;
  if (!invoice || !order?.order?.sellerOrders.some((s) => s.id === sellerOrder)) {
    return (
      <>
        {back}
        <div className="empty">
          <h1>請求書がまだありません</h1>
          <p>請求書は、商品を発送すると見られるようになります。発送の直後は、少し待ってから開き直してください。</p>
          <Link href={`/orders/${id}`} className="button">注文の内容へ</Link>
        </div>
      </>
    );
  }
  const reduced = invoice.lines.some((l) => l.taxCategory === TaxCategory.REDUCED);
  return (
    <>
      {back}
      <div className="head">
        <h1>請求書</h1>
        <PrintButton />
      </div>
      <article className="panel invoice">
        <dl className="tracking">
          <div><dt>宛名</dt><dd>{order.order.shippingAddress?.recipientName} さま</dd></div>
          <div><dt>請求書の番号</dt><dd>{invoice.number}</dd></div>
          <div><dt>取引日</dt><dd>{dayLabel(invoice.issuedAt?.seconds)}</dd></div>
          <div><dt>注文番号</dt><dd>{invoice.orderNumber}</dd></div>
        </dl>
        <table>
          <thead><tr><th>商品</th><th>単価</th><th>数量</th><th>小計</th></tr></thead>
          <tbody>
            {invoice.lines.map((l) => (
              <tr key={l.skuId}>
                <td>{l.productName}{l.skuName && `（${l.skuName}）`}{l.taxCategory === TaxCategory.REDUCED && " ※"}</td>
                <td>{yen(l.unitPriceYen)}{l.optionsYen > 0n && <><br /><span className="sub">追加の料金 {yen(l.optionsYen)}</span></>}</td><td>{String(l.quantity)}</td><td>{yen(l.amountYen)}</td>
              </tr>
            ))}
            <tr><td colSpan={3}>送料</td><td>{yen(invoice.shippingFeeYen)}</td></tr>
            {invoice.discountYen > 0n && <tr><td colSpan={3}>店舗のクーポンによる値引き</td><td>-{yen(invoice.discountYen)}</td></tr>}
          </tbody>
        </table>
        {reduced && <p className="sub">※は軽減税率の対象です。{invoice.lines.some((l) => l.optionsYen > 0n) && "追加の料金は、標準税率の対象です。"}</p>}
        <dl className="totals">
          <Taxes taxes={invoice.taxes} />
          <div className="sum"><dt>合計（税込み）</dt><dd className="price">{yen(invoice.totalYen)}</dd></div>
          {invoice.mallDiscountYen + invoice.points > 0n && (
            <div>
              {invoice.mallDiscountYen > 0n && <><dt className="sub">うちモールのクーポンでの支払い</dt><dd className="sub">{yen(invoice.mallDiscountYen)}</dd></>}
              {invoice.points > 0n && <><dt className="sub">うちポイントでの支払い</dt><dd className="sub">{yen(invoice.points)}</dd></>}
              <dt className="sub">うちカードでの支払い</dt><dd className="sub">{yen(invoice.totalYen - invoice.mallDiscountYen - invoice.points)}</dd>
            </div>
          )}
        </dl>
        <section>
          <h2>販売業者</h2>
          <p>{invoice.legalName}（{invoice.shopName}）<br />{invoice.address}</p>
          <p>{invoice.registrationNumber ? `登録番号 ${invoice.registrationNumber}` : "登録番号はありません。適格請求書にはなりません。"}</p>
          <p className="sub">支払いは済んでいます。nakamise が販売業者に代わって発行しました。</p>
        </section>
        {invoice.credits.map((c) => (
          <section key={c.number}>
            <h2>返品の明細</h2>
            <p className="sub">{c.number}　{dayLabel(c.issuedAt?.seconds)}</p>
            <dl className="totals">
              <Taxes taxes={c.taxes} />
              <div className="sum"><dt>返品した額（税込み）</dt><dd className="price">{yen(c.amountYen)}</dd></div>
            </dl>
          </section>
        ))}
      </article>
    </>
  );
}

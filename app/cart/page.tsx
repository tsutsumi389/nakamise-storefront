import { CartIssue } from "@nakamise/contracts/order/v1/order_service";
import type { Metadata } from "next";
import Link from "next/link";
import { CartItemForm } from "@/components/cart-item-form";
import { ProductImage } from "@/components/product-image";
import { Totals } from "@/components/totals";
import { points, yen } from "@/lib/format";
import { issueLabel } from "@/lib/order-text";
import { getCart } from "@/lib/orders";

export const metadata: Metadata = { title: "カート" };

export default async function CartPage() {
  const cart = await getCart();
  if (!cart || cart.shops.length === 0) {
    return (
      <div className="empty">
        <h1>カートは空です</h1>
        <p>気になる商品を選んで、カートに入れてください。複数の店舗の商品を、まとめて注文できます。</p>
        <Link href="/" className="button">商品を探す</Link>
      </div>
    );
  }
  return (
    <>
      <div className="head"><h1>カート</h1></div>
      <div className="split">
        <div className="stack">
          {cart.shops.map((shop) => (
            <section key={shop.shopId} className="panel" aria-labelledby={`shop-${shop.shopId}`}>
              <h2 id={`shop-${shop.shopId}`}><Link href={`/shops/${shop.shopId}`}>{shop.shopName}</Link></h2>
              <ul className="items">
                {shop.lines.map((l) => {
                  const issue = issueLabel(l.issue, l.available);
                  return (
                    <li key={l.skuId}>
                      <ProductImage src={l.imageUrl || undefined} alt={l.productName} />
                      <div>
                        <Link href={`/products/${l.productId}`}>{l.productName}</Link>
                        {l.skuName && <p className="sub">{l.skuName}</p>}
                        {issue && <p className="error">{issue}</p>}
                        <CartItemForm sku={l.skuId} name={l.productName} quantity={Number(l.quantity)} />
                      </div>
                      <p className="price">{l.issue === CartIssue.UNSPECIFIED ? yen(l.unitPriceYen * l.quantity) : ""}</p>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
        <aside className="panel side" aria-label="合計">
          <Totals shops={cart.shops} mallDiscount={0n} used={0n} couponName="" total={cart.totalYen} />
          {cart.pointsToEarn > 0n && <p className="sub">{points(cart.pointsToEarn)}もらえます。クーポンとポイントは、次の画面で使えます。</p>}
          {cart.orderable ? (
            <Link href="/checkout" className="button">注文手続きへ進む</Link>
          ) : (
            <p className="notice">注文できない商品があります。数量を変えるか、カートから外してください。</p>
          )}
        </aside>
      </div>
    </>
  );
}

import { CartIssue } from "@nakamise/contracts/order/v1/order_service";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CartItemForm } from "@/components/cart-item-form";
import { TruckIcon } from "@/components/icons";
import { ProductImage } from "@/components/product-image";
import { RecordExperiment } from "@/components/record-experiment";
import { ForYouShelf, RecommendedShelf, ViewedShelf } from "@/components/suggestions";
import { Steps } from "@/components/steps";
import { Totals } from "@/components/totals";
import { listAddresses } from "@/lib/addresses";
import { getShop } from "@/lib/api";
import { experimentOn } from "@/lib/experiments";
import { dateOnlyLabel, points, untilFreeShipping, yen } from "@/lib/format";
import { imageTrials } from "@/lib/image-tests";
import { imageOf } from "@/lib/image-test-rules";
import { answersLabel, partsOf } from "@/lib/options";
import { issueLabel, unpaidOf } from "@/lib/order-text";
import { getCart, listOrders } from "@/lib/orders";
import { unlisted } from "@/lib/seo";
import { getMember } from "@/lib/session";

export const metadata: Metadata = { title: "カート", ...unlisted };

export default async function CartPage() {
  // 送料を合わせるため、会員は、いつもの届け先へ送るときの額で見せる。
  const saved = await getMember().then((m) => (m ? listAddresses() : [])).catch((e: unknown) => { console.error(e); return []; });
  const cart = await getCart("", 0n, saved[0]?.content?.prefecture);
  if (!cart || cart.shops.length === 0) {
    return (
      <><div className="empty">
        <h1>カートは空です</h1>
        <p>気になる商品を選んで、カートに入れてください。複数の店舗の商品を、まとめて注文できます。</p>
        <Link href="/" className="button">商品を探す</Link>
      </div>
      <Suspense><ViewedShelf /><ForYouShelf /></Suspense></>
    );
  }
  // 本人認証の途中で戻った人に、続きを案内する。注文を読めなくても、カートは見せる。
  const unpaid = await getMember().then(async (m) => (m ? unpaidOf((await listOrders()).orders) : undefined)).catch((e: unknown) => { console.error(e); return undefined; });
  const heldOnly = cart.shops.flatMap((s) => s.lines).every((l) => l.issue === CartIssue.UNSPECIFIED
    || ((l.issue === CartIssue.OUT_OF_STOCK || l.issue === CartIssue.INSUFFICIENT_STOCK) && unpaid?.skus.has(l.skuId)));
  const trials = await imageTrials();
  const suggestions = await experimentOn("cart", true);
  // 送料の決まりを読めなくても、カートは見せる。
  const rules = new Map(await Promise.all(cart.shops.map(async (s) => [s.shopId, (await getShop(s.shopId).catch((e: unknown) => { console.error(e); return undefined; }))?.shippingRule] as const)));
  return (
    <>
      <Steps now={0} />
      <div className="head"><h1>カート</h1></div>
      {unpaid && (
        <div className="done added">
          <span>支払いの途中の注文があります。</span>
          <Link href={`/orders/${unpaid.id}`} className="button">注文の続きへ進む</Link>
        </div>
      )}
      <div className="split">
        <div className="stack">
          {cart.shops.map((shop) => {
            const rest = untilFreeShipping(shop.itemsTotalYen, shop.shippingFeeYen, rules.get(shop.shopId)?.freeThresholdYen);
            return <section key={shop.shopId} className="panel" aria-labelledby={`shop-${shop.shopId}`}>
              <h2 id={`shop-${shop.shopId}`}><Link href={`/shops/${shop.shopId}`}>{shop.shopName}</Link></h2>
              <ul className="items">
                {shop.lines.map((l) => {
                  const issue = issueLabel(l.issue, l.available, unpaid?.skus.has(l.skuId));
                  return (
                    <li key={l.skuId}>
                      <ProductImage src={imageOf(trials, l.productId, l.imageUrl) || undefined} alt={l.productName} />
                      <div>
                        <Link href={`/products/${l.productId}`}>{l.productName}</Link>
                        {l.skuName && <p className="sub">{l.skuName}</p>}
                        {issue && <p className="error">{issue}</p>}
                        {l.issue === CartIssue.OPTIONS_CHANGED ? <CartItemForm sku={l.skuId} name={l.productName} quantity={0} fixed />
                          : l.customizations.length === 0 ? <CartItemForm sku={l.skuId} name={l.productName} quantity={Number(l.quantity)} />
                          : partsOf(l).map((p) => {
                            const [key, label] = [JSON.stringify(p.answers), answersLabel(p.answers)];
                            return <div key={key} className="part"><p className="answers">{label}</p><CartItemForm sku={l.skuId} name={`${l.productName}（${label}）`} quantity={Number(p.quantity)} answers={key} /></div>;
                          })}
                        {l.optionsYen > 0n && <p className="sub">追加の料金 {yen(l.optionsYen)}を含みます</p>}
                      </div>
                      <p className="price">{l.issue === CartIssue.UNSPECIFIED ? yen(l.unitPriceYen * l.quantity + l.optionsYen) : ""}</p>
                    </li>
                  );
                })}
              </ul>
              {shop.shipBy && <p className="sub ship-by">いま注文すると、{dateOnlyLabel(shop.shipBy)}までに発送します。</p>}
              {rest !== undefined && <p className="until"><TruckIcon /><span>あと<strong>{yen(rest)}</strong>で、この店舗の送料が無料になります。<Link href={`/shops/${shop.shopId}`}>店舗の商品を見る</Link></span></p>}
            </section>;
          })}
        </div>
        <aside className="panel side" aria-label="合計">
          <Totals shops={cart.shops} mallDiscount={0n} used={0n} couponName="" total={cart.totalYen} />
          {cart.pointsToEarn > 0n && <p className="sub">{points(cart.pointsToEarn)}もらえます。クーポンとポイントは、次の画面で使えます。</p>}
          {cart.orderable ? (
            <div className="go">
              <p aria-hidden="true"><span className="sub">合計（税込み）</span><span className="price">{yen(cart.totalYen)}</span></p>
              <Link href="/checkout" className="button">注文手続きへ進む</Link>
            </div>
          ) : (
            <p className="notice">{heldOnly ? "この商品は、支払いの途中の注文に入っています。「注文の続きへ進む」から確かめてください。" : "注文できない商品があります。数量を変えるか、カートから外してください。"}</p>
          )}
        </aside>
      </div>
      <RecordExperiment experiment={suggestions.experiment} />
      {!suggestions.b && <Suspense><RecommendedShelf title="こちらもいかがですか" products={cart.shops.flatMap((s) => s.lines.map((l) => l.productId))} /></Suspense>}
    </>
  );
}

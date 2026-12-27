import type { Metadata } from "next";
import { randomUUID } from "node:crypto";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CheckoutForm } from "@/components/checkout-form";
import { type CouponChoice, DiscountForm } from "@/components/discount-form";
import { LoginGate } from "@/components/login-gate";
import { Steps } from "@/components/steps";
import { Totals } from "@/components/totals";
import { listAddresses } from "@/lib/addresses";
import { listCoupons } from "@/lib/api";
import { conditionLabel, couponIssueLabel, discountLabel } from "@/lib/coupon-text";
import { points as pointsLabel, yen } from "@/lib/format";
import { getCart } from "@/lib/orders";
import { getMember } from "@/lib/session";

export const metadata: Metadata = { title: "注文手続き" };

export default async function CheckoutPage({ searchParams }: PageProps<"/checkout">) {
  const params = await searchParams;
  const code = (typeof params.coupon === "string" ? params.coupon : "").trim().slice(0, 50);
  const want = typeof params.points === "string" && /^\d{1,9}$/.test(params.points) ? BigInt(params.points) : 0n;
  const cart = await getCart(code, want);
  if (!cart?.orderable) redirect("/cart");
  if (!(await getMember())) return <LoginGate title="ログインして注文に進む" next="/checkout" />;
  // 住所帳を読めなくても、届け先を入力すれば注文できる。
  const [saved, coupons] = await Promise.all([
    listAddresses().catch((e: unknown) => { console.error(e); return []; }),
    listCoupons(cart.shops.map((s) => s.shopId)),
  ]);
  const addresses = saved.flatMap(({ id, content: a }) => a ? [{ id, name: `${a.recipientName} 様`, text: `〒${a.postalCode.slice(0, 3)}-${a.postalCode.slice(3)} ${a.prefecture}${a.addressLine1} ${a.addressLine2}` }] : []);
  const lines = cart.shops.flatMap((s) => s.lines).map((l) => ({ skuId: l.skuId, quantity: String(l.quantity) }));
  const choices: CouponChoice[] = coupons.flatMap(({ shopId, content: c }) => c ? [{
    code: c.code, name: c.name, discount: discountLabel(c), condition: conditionLabel(c, cart.shops.find((s) => s.shopId === shopId)?.shopName),
  }] : []);
  // 使えないクーポンは付けずに注文する。ポイントは、使える分だけにする。
  const applied = cart.couponName ? code.toUpperCase() : "";
  return (
    <>
      <Steps now={1} />
      <div className="head"><h1>注文手続き</h1><Link href="/cart" className="link">カートに戻って直す</Link></div>
      <CheckoutForm
        firstKey={randomUUID()} lines={JSON.stringify(lines)} total={String(cart.totalYen)} totalLabel={yen(cart.totalYen)} addresses={addresses}
        coupon={applied} points={String(cart.points)}
        discount={
          <DiscountForm
            coupons={choices} code={code.toUpperCase()} applied={cart.couponName} issue={couponIssueLabel[cart.couponIssue]}
            points={String(cart.points)} balance={pointsLabel(cart.pointsBalance)} max={String(cart.maxPoints)}
            over={want > cart.points ? `この注文で使えるのは${pointsLabel(cart.maxPoints)}までです。` : undefined}
          />
        }
      >
        <h2>注文の内容</h2>
        {cart.shops.map((s) => (
          <div key={s.shopId}>
            <h3>{s.shopName}</h3>
            <ul className="brief">
              {s.lines.map((l) => (
                <li key={l.skuId}>
                  <span>{l.productName}{l.skuName && `（${l.skuName}）`}</span>
                  <span>{String(l.quantity)}点</span>
                  <span>{yen(l.unitPriceYen * l.quantity)}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
        <Totals shops={cart.shops} mallDiscount={cart.mallDiscountYen} used={cart.points} couponName={cart.couponName} total={cart.totalYen} />
        {cart.pointsToEarn > 0n && <p className="sub">{pointsLabel(cart.pointsToEarn)}もらえます。配達から14日たつと使えます。</p>}
      </CheckoutForm>
    </>
  );
}

import type { Metadata } from "next";
import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { CheckoutForm } from "@/components/checkout-form";
import { LoginGate } from "@/components/login-gate";
import { Totals } from "@/components/totals";
import { listAddresses } from "@/lib/addresses";
import { yen } from "@/lib/format";
import { getCart } from "@/lib/orders";
import { getMember } from "@/lib/session";

export const metadata: Metadata = { title: "注文手続き" };

export default async function CheckoutPage() {
  const cart = await getCart();
  if (!cart?.orderable) redirect("/cart");
  if (!(await getMember())) return <LoginGate title="ログインして注文に進む" next="/checkout" />;
  // 住所帳を読めなくても、届け先を入力すれば注文できる。
  const saved = await listAddresses().catch((e: unknown) => { console.error(e); return []; });
  const addresses = saved.flatMap(({ id, content: a }) => a ? [{ id, name: `${a.recipientName} 様`, text: `〒${a.postalCode.slice(0, 3)}-${a.postalCode.slice(3)} ${a.prefecture}${a.addressLine1} ${a.addressLine2}` }] : []);
  const lines = cart.shops.flatMap((s) => s.lines).map((l) => ({ skuId: l.skuId, quantity: String(l.quantity) }));
  return (
    <>
      <div className="head"><h1>注文手続き</h1></div>
      <CheckoutForm firstKey={randomUUID()} lines={JSON.stringify(lines)} total={String(cart.totalYen)} totalLabel={yen(cart.totalYen)} addresses={addresses}>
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
        <Totals shops={cart.shops} total={cart.totalYen} />
      </CheckoutForm>
    </>
  );
}

import type { Metadata } from "next";
import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { CheckoutForm } from "@/components/checkout-form";
import { Totals } from "@/components/totals";
import { yen } from "@/lib/format";
import { getCart } from "@/lib/orders";

export const metadata: Metadata = { title: "注文手続き" };

export default async function CheckoutPage() {
  const cart = await getCart();
  if (!cart?.orderable) redirect("/cart");
  const lines = cart.shops.flatMap((s) => s.lines).map((l) => ({ skuId: l.skuId, quantity: String(l.quantity) }));
  return (
    <>
      <div className="head"><h1>注文手続き</h1></div>
      <CheckoutForm firstKey={randomUUID()} lines={JSON.stringify(lines)} total={String(cart.totalYen)} totalLabel={yen(cart.totalYen)}>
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

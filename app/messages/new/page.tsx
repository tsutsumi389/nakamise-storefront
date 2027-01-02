import type { Metadata } from "next";
import { randomUUID } from "node:crypto";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LoginGate } from "@/components/login-gate";
import { StartForm } from "@/components/message-forms";
import { getProduct, getShop } from "@/lib/api";
import { resumeOrder } from "@/lib/orders";
import { unlisted } from "@/lib/seo";
import { getMember } from "@/lib/session";

export const metadata: Metadata = { title: "店舗に問い合わせる", ...unlisted };

export default async function NewMessagePage({ searchParams }: PageProps<"/messages/new">) {
  const params = await searchParams;
  const one = (k: string) => { const v = params[k]; return typeof v === "string" ? v : ""; };
  const [productId, orderId, sellerOrderId] = [one("product"), one("order"), one("shop")];
  if (!(await getMember())) {
    const q = productId ? `product=${encodeURIComponent(productId)}` : `order=${encodeURIComponent(orderId)}&shop=${encodeURIComponent(sellerOrderId)}`;
    return <LoginGate title="ログインして店舗に問い合わせる" next={`/messages/new?${q}`} />;
  }
  let to: { shop: string; about: string; back: string } | undefined;
  if (productId) {
    const product = await getProduct(productId);
    const shop = product && (await getShop(product.shopId));
    to = product && { shop: shop?.profile?.name ?? "", about: product.content?.name ?? "", back: `/products/${productId}` };
  } else if (orderId) {
    const order = (await resumeOrder(orderId))?.order;
    const shop = order?.sellerOrders.find((s) => s.id === sellerOrderId);
    to = order && shop && { shop: shop.shopName, about: `注文番号 ${order.number}`, back: `/orders/${orderId}` };
  }
  if (!to) notFound();
  return (
    <div className="narrow">
      <nav className="crumbs" aria-label="いまの場所"><Link href={to.back}>{to.about}</Link></nav>
      <div className="head"><h1>{to.shop}に問い合わせる</h1></div>
      <StartForm product={productId} order={productId ? "" : orderId} sellerOrder={productId ? "" : sellerOrderId} firstKey={randomUUID()} />
    </div>
  );
}

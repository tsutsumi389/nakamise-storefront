import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductImage } from "@/components/product-image";
import { getAvailability, getProduct, getShop } from "@/lib/api";
import { priceRange, shippingLabel, stockLabel, yen } from "@/lib/format";

export async function generateMetadata({ params }: PageProps<"/products/[id]">): Promise<Metadata> {
  const product = await getProduct((await params).id);
  return { title: product?.content?.name, description: product?.content?.description.slice(0, 120) };
}

export default async function ProductPage({ params }: PageProps<"/products/[id]">) {
  const product = await getProduct((await params).id);
  if (!product?.content) notFound();
  const { content, skus } = product;
  const [shop, stock] = await Promise.all([getShop(product.shopId), getAvailability(skus.map((s) => s.id))]);

  return (
    <article className="product">
      <div className="photos">
        <ProductImage src={content.imageUrls[0]} alt={content.name} eager />
        {content.imageUrls.slice(1).map((url, i) => (
          <ProductImage key={url} src={url} alt={`${content.name}（${i + 2}枚目）`} />
        ))}
      </div>
      <div>
        {shop && <Link href={`/shops/${shop.id}`} className="shop">{shop.profile?.name}</Link>}
        <h1>{content.name}</h1>
        <p className="big price">{priceRange(skus.map((s) => s.priceYen))}<small>（税込み）</small></p>
        {shop?.shippingRule && <p>{shippingLabel(shop.shippingRule.flatFeeYen, shop.shippingRule.freeThresholdYen)}</p>}
        <h2>種類と在庫</h2>
        <ul className="skus">
          {skus.map((s) => {
            const label = stockLabel(stock.get(s.id));
            return (
              <li key={s.id}>
                <span>{s.name || content.name}</span>
                <span className="price">{yen(s.priceYen)}</span>
                <span className={label === "売り切れ" ? "stock out" : "stock"}>{label}</span>
              </li>
            );
          })}
        </ul>
        <h2>商品の説明</h2>
        <p className="text">{content.description || "説明はありません。"}</p>
      </div>
    </article>
  );
}

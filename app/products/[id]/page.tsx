import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { TruckIcon } from "@/components/icons";
import { ProductGrid } from "@/components/product-grid";
import { ProductImage } from "@/components/product-image";
import { getAvailability, getCategories, getProduct, getShop, searchProducts } from "@/lib/api";
import { listHref, priceRange, shippingLabel, stockLabel, stockLevel, yen } from "@/lib/format";

export async function generateMetadata({ params }: PageProps<"/products/[id]">): Promise<Metadata> {
  const product = await getProduct((await params).id);
  return { title: product?.content?.name, description: product?.content?.description.slice(0, 120) };
}

export default async function ProductPage({ params }: PageProps<"/products/[id]">) {
  const product = await getProduct((await params).id);
  if (!product?.content) notFound();
  const { content, skus } = product;
  const [shop, stock, categories, sameShop] = await Promise.all([
    getShop(product.shopId),
    getAvailability(skus.map((s) => s.id)),
    getCategories(),
    searchProducts({ shopId: product.shopId }),
  ]);
  const category = categories.find((c) => c.id === content.categoryId);
  const others = (sameShop?.products ?? []).filter((p) => p.id !== product.id).slice(0, 4);

  return (
    <>
      <nav className="crumbs" aria-label="いまの場所">
        <Link href="/">すべての商品</Link>
        {category && <Link href={listHref({ category: category.id })}>{category.name}</Link>}
      </nav>
      <article className="product">
        <div className="photos">
          <ProductImage src={content.imageUrls[0]} alt={content.name} eager />
          {content.imageUrls.slice(1).map((url, i) => (
            <ProductImage key={url} src={url} alt={`${content.name}（${i + 2}枚目）`} />
          ))}
        </div>
        <div className="detail">
          <div>
            {shop && <Link href={`/shops/${shop.id}`} className="badge">{shop.profile?.name}</Link>}
            <h1>{content.name}</h1>
            <p className="big price">{priceRange(skus.map((s) => s.priceYen))}<small>（税込み）</small></p>
          </div>
          <div>
            <h2>種類と在庫</h2>
            <ul className="skus">
              {skus.map((s) => (
                <li key={s.id}>
                  <span>{s.name || content.name}</span>
                  <span className="price">{yen(s.priceYen)}</span>
                  <span className="stock" data-level={stockLevel(stock.get(s.id))}>{stockLabel(stock.get(s.id))}</span>
                </li>
              ))}
            </ul>
          </div>
          {shop?.shippingRule && (
            <p className="delivery"><TruckIcon />{shippingLabel(shop.shippingRule.flatFeeYen, shop.shippingRule.freeThresholdYen)}</p>
          )}
          <div>
            <h2>商品の説明</h2>
            <p className="text">{content.description || "説明はありません。"}</p>
          </div>
        </div>
      </article>
      {others.length > 0 && (
        <section>
          <div className="head"><h2>同じ店舗の商品</h2></div>
          <ProductGrid products={others} showShop={false} />
        </section>
      )}
    </>
  );
}

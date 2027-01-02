import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AddToCart } from "@/components/add-to-cart";
import { FavoriteButton } from "@/components/favorite-button";
import { TruckIcon } from "@/components/icons";
import { JsonLd } from "@/components/json-ld";
import { ProductGrid } from "@/components/product-grid";
import { ProductImage } from "@/components/product-image";
import { RecordView } from "@/components/record-view";
import { Reviews } from "@/components/reviews";
import { Stars } from "@/components/stars";
import { ShopLogo } from "@/components/shop-page";
import { ViewedShelf } from "@/components/suggestions";
import { getAvailability, getCategories, getProduct, getShop, listRelated, listReviews, searchProducts } from "@/lib/api";
import { env } from "@/lib/env";
import { isFavorite } from "@/lib/favorites";
import { dateOnlyLabel, listHref, priceRange, shippingLabel, stockLabel, stockLevel, yen } from "@/lib/format";
import { shownPhotos } from "@/lib/image-tests";
import { breadcrumbs, productLd } from "@/lib/json-ld";
import { listedPage } from "@/lib/listed";
import { optionFields } from "@/lib/options";
import { summaryOf } from "@/lib/seo";
import { getMember } from "@/lib/session";

export async function generateMetadata({ params }: PageProps<"/products/[id]">): Promise<Metadata> {
  const product = await getProduct((await params).id);
  if (!product?.content) return {};
  const { name, description, imageUrls } = product.content;
  const shop = description ? undefined : await getShop(product.shopId);
  return listedPage({
    path: `/products/${product.id}`, title: name, images: imageUrls,
    description: summaryOf(description) ?? (shop?.profile && `${shop.profile.name}の「${name}」です。`),
  });
}

export default async function ProductPage({ params, searchParams }: PageProps<"/products/[id]">) {
  const [{ id }, { reviews: page, sku }] = await Promise.all([params, searchParams]);
  const product = await getProduct(id);
  if (!product?.content) notFound();
  const { content, skus } = product;
  const [shop, stock, categories, sameShop, related, reviews, member, favorite] = await Promise.all([
    getShop(product.shopId),
    getAvailability(skus.map((s) => s.id)),
    getCategories(),
    searchProducts({ shopId: product.shopId, pageSize: 9 }),
    listRelated(id),
    listReviews(id, typeof page === "string" ? page : undefined),
    getMember().catch(() => undefined),
    isFavorite(id),
  ]);
  const category = categories.find((c) => c.id === content.categoryId);
  const others = (sameShop?.products ?? []).filter((p) => p.productId !== id && !related.some((r) => r.productId === p.productId)).slice(0, 4);

  const photos = await shownPhotos(id, content.imageUrls);
  const soldOut = skus.every((s) => stockLevel(stock.get(s.id)) === "none");

  const site = env("PUBLIC_URL");

  return (
    <>
      <JsonLd data={productLd({ site, product, shop, stock, rating: reviews })} />
      <JsonLd data={breadcrumbs(site, [{ name: "すべての商品", href: "/" }, ...(category ? [{ name: category.name, href: listHref({ category: category.id }) }] : []), { name: content.name, href: `/products/${id}` }])} />
      <RecordView product={id} />
      <nav className="crumbs" aria-label="いまの場所">
        <Link href="/">すべての商品</Link>
        {category && <Link href={listHref({ category: category.id })}>{category.name}</Link>}
      </nav>
      <article className="product">
        <div className="photos">
          <ProductImage src={photos[0]} alt={content.name} eager />
          {photos.slice(1).map((url, i) => (
            <ProductImage key={url} src={url} alt={`${content.name}（${i + 2}枚目）`} />
          ))}
        </div>
        <div className="detail">
          <div>
            {shop && <Link href={`/shops/${shop.id}`} className="badge"><ShopLogo src={shop.design?.logoUrl} />{shop.profile?.name}</Link>}
            <h1>{content.name}</h1>
            {reviews && reviews.count > 0n && <a href="#reviews" className="rating"><Stars ratingX10={reviews.ratingX10} count={reviews.count} /></a>}
            <p className="big price">{priceRange(skus.map((s) => s.priceYen))}<small>（税込み）</small></p>
          </div>
          <AddToCart product={id} chosen={typeof sku === "string" ? sku : undefined}
            skus={skus.map((s) => ({
              id: s.id, name: s.name || (skus.length > 1 ? content.name : ""), price: yen(s.priceYen), stock: stockLabel(stock.get(s.id)), level: stockLevel(stock.get(s.id)),
            }))}
            options={optionFields(content.options)}
          />
          {soldOut && related.some((p) => p.inStock) && <a href="#related" className="button">いま買える、近い商品を見る</a>}
          <FavoriteButton product={id} on={favorite} member={member !== undefined} />
          {shop?.shippingRule && (
            <p className="delivery">
              <TruckIcon />
              <span>{shippingLabel(shop.shippingRule)}{shop.shipBy && <><br />いま注文すると、<b>{dateOnlyLabel(shop.shipBy)}までに発送</b></>}</span>
            </p>
          )}
          <div>
            <h2>商品の説明</h2>
            <p className="text">{content.description || "説明はありません。"}</p>
          </div>
          <p className="asks">
            <Link href={`/messages/new?product=${id}`}>店舗に質問する</Link>
            <Link href={`/products/${id}/report`} className="link">問題のある商品として知らせる</Link>
          </p>
        </div>
      </article>
      {reviews && <Reviews productId={id} reviews={reviews.reviews} next={reviews.nextPageToken} paged={typeof page === "string"} />}
      {related.length > 0 && (
        <section id="related">
          <div className="head"><h2>この商品を見た人へのおすすめ</h2></div>
          <ProductGrid products={related} />
        </section>
      )}
      {others.length > 0 && (
        <section>
          <div className="head"><h2>同じ店舗の商品</h2></div>
          <ProductGrid products={others} showShop={false} />
        </section>
      )}
      <Suspense><ViewedShelf except={id} /></Suspense>
    </>
  );
}

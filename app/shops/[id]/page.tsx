import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { TruckIcon } from "@/components/icons";
import { ProductGrid } from "@/components/product-grid";
import { ProductImage } from "@/components/product-image";
import { getShop, searchProducts } from "@/lib/api";
import { shippingLabel } from "@/lib/format";

export async function generateMetadata({ params }: PageProps<"/shops/[id]">): Promise<Metadata> {
  const shop = await getShop((await params).id);
  return { title: shop?.profile?.name, description: shop?.profile?.description.slice(0, 120) };
}

export default async function ShopPage({ params, searchParams }: PageProps<"/shops/[id]">) {
  const { id } = await params;
  const page = (await searchParams).page;
  const shop = await getShop(id);
  if (!shop?.profile) notFound();
  const { profile, shippingRule } = shop;
  const result = await searchProducts({ shopId: id, pageToken: typeof page === "string" ? page : undefined });
  const products = result?.products ?? [];
  const images = [...new Set(products.flatMap((p) => p.content?.imageUrls[0] ?? []))].slice(0, 3);

  return (
    <>
      <div className="cover">
        <div>
          <h1>{profile.name}</h1>
          <p className="text">{profile.description}</p>
          {shippingRule && <p className="delivery"><TruckIcon />{shippingLabel(shippingRule.flatFeeYen, shippingRule.freeThresholdYen)}</p>}
        </div>
        {images.length === 3 && (
          <div className="trio" aria-hidden="true">
            {images.map((src) => <ProductImage key={src} src={src} alt="" eager />)}
          </div>
        )}
      </div>
      {!shop.acceptingOrders && <p className="notice">この店舗は休止中です。再開するまで注文できません。</p>}
      {products.length > 0 ? (
        <ProductGrid products={products} showShop={false} />
      ) : (
        <div className="empty"><p>販売中の商品はありません。</p></div>
      )}
      {result?.nextPageToken && (
        <nav className="pages" aria-label="ページ">
          <Link className="button" href={`/shops/${id}?page=${result.nextPageToken}`}>次のページ</Link>
        </nav>
      )}
      <section id="seller">
        <div className="head"><h2>販売業者の情報</h2></div>
        <dl className="seller">
          <div><dt>販売業者</dt><dd>{profile.legalName}</dd></div>
          <div><dt>住所</dt><dd>{profile.address}</dd></div>
          <div><dt>電話番号</dt><dd>{profile.phone}</dd></div>
          <div><dt>メール</dt><dd>{profile.email}</dd></div>
          {profile.invoiceRegistrationNumber && <div><dt>登録番号</dt><dd>{profile.invoiceRegistrationNumber}</dd></div>}
          {shippingRule && <div><dt>送料</dt><dd>{shippingLabel(shippingRule.flatFeeYen, shippingRule.freeThresholdYen)}</dd></div>}
        </dl>
      </section>
    </>
  );
}

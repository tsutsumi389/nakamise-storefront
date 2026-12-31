import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ShopProfile } from "@nakamise/contracts/seller/v1/seller_service";
import type { CSSProperties, ReactNode } from "react";
import { ProductGrid } from "@/components/product-grid";
import { ShopCover, ShopStories } from "@/components/shop-page";
import { getShop, listProducts, searchProducts } from "@/lib/api";
import { lookOf, shownSections } from "@/lib/shop-design";
import { closedLabel, regionalFees, shippingLabel, todayInJapan, yen } from "@/lib/format";

export async function generateMetadata({ params }: PageProps<"/shops/[id]">): Promise<Metadata> {
  const shop = await getShop((await params).id);
  if (!shop?.acceptingOrders) return { title: shop?.profile?.name };
  return { title: shop?.profile?.name, description: (shop.profile?.description || shop.design?.tagline)?.slice(0, 120) };
}

export default async function ShopPage({ params, searchParams }: PageProps<"/shops/[id]">) {
  const { id } = await params;
  const page = (await searchParams).page;
  const shop = await getShop(id);
  if (!shop?.profile) notFound();
  // 休止中は、店舗が書いた文と写真を出さない。運営が、問題のある店舗を休止させるため。
  if (!shop.acceptingOrders) {
    return (
      <>
        <div className="head"><h1>{shop.profile.name}</h1></div>
        <p className="notice">この店舗は休止中です。再開するまで注文できません。</p>
        <Seller profile={shop.profile} />
      </>
    );
  }
  const { profile, shippingRule, shippingSchedule: schedule, design } = shop;
  const closed = schedule && closedLabel(schedule, todayInJapan());
  const look = lookOf(design);
  const first = typeof page !== "string";
  // 続きのページでは、読み物を繰り返さない。
  const sections = first ? design?.sections ?? [] : [];
  const [result, picked] = await Promise.all([
    searchProducts({ shopId: id, page: first ? undefined : page }),
    listProducts([...new Set(sections.flatMap((s) => s.productIds))]),
  ]);
  const products = result?.products ?? [];
  const stories = shownSections(sections, picked.filter((p) => p.shopId === id));
  const photos = [...new Set(products.flatMap((p) => p.imageUrl || []))].slice(0, 3);

  return (
    <div className="shop-page" data-font={look.font} style={look.colors as CSSProperties}>
      <ShopCover shop={shop} look={look} photos={photos} />
      {first && design?.announcement && <p className="shop-news"><b>お知らせ</b><span className="text">{design.announcement}</span></p>}
      <ShopStories sections={stories} />
      {stories.length > 0 && <div className="head all-products"><h2>すべての商品</h2></div>}
      {products.length > 0 ? (
        <ProductGrid products={products} showShop={false} large={look.large} />
      ) : (
        <div className="empty"><p>販売中の商品はありません。</p></div>
      )}
      {result?.nextPageToken && (
        <nav className="pages" aria-label="ページ">
          <Link className="button" href={`/shops/${id}?page=${result.nextPageToken}`}>次のページ</Link>
        </nav>
      )}
      <Seller profile={profile}>
        {shippingRule && <div><dt>送料</dt><dd>
          {shippingLabel(shippingRule)}
          {shippingRule.regionalFees.length > 0 && <ul className="fees">
            {regionalFees(shippingRule.regionalFees).map((r) => <li key={String(r.fee)}>{r.fee > 0n ? yen(r.fee) : "無料"}: {r.prefectures}</li>)}
            <li>{shippingRule.flatFeeYen > 0n ? yen(shippingRule.flatFeeYen) : "無料"}: そのほかの都道府県</li>
          </ul>}
        </dd></div>}
        {!!schedule?.leadDays && <div><dt>発送までの日数</dt><dd>注文の翌日から{schedule.leadDays}営業日以内</dd></div>}
        {closed && <div><dt>休業日</dt><dd>{closed}</dd></div>}
      </Seller>
    </div>
  );
}

function Seller({ profile, children }: { profile: ShopProfile; children?: ReactNode }) {
  return (
    <section id="seller">
      <div className="head"><h2>販売業者の情報</h2></div>
      <dl className="seller">
        <div><dt>販売業者</dt><dd>{profile.legalName}</dd></div>
        <div><dt>住所</dt><dd>{profile.address}</dd></div>
        <div><dt>電話番号</dt><dd>{profile.phone}</dd></div>
        <div><dt>メール</dt><dd>{profile.email}</dd></div>
        {profile.invoiceRegistrationNumber && <div><dt>登録番号</dt><dd>{profile.invoiceRegistrationNumber}</dd></div>}
        {children}
      </dl>
    </section>
  );
}

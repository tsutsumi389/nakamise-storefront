import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { TruckIcon } from "@/components/icons";
import { ProductGrid } from "@/components/product-grid";
import { ProductImage } from "@/components/product-image";
import { getShop, searchProducts } from "@/lib/api";
import { closedLabel, dateOnlyLabel, regionalFees, shippingLabel, todayInJapan, yen } from "@/lib/format";

export async function generateMetadata({ params }: PageProps<"/shops/[id]">): Promise<Metadata> {
  const shop = await getShop((await params).id);
  return { title: shop?.profile?.name, description: shop?.profile?.description.slice(0, 120) };
}

export default async function ShopPage({ params, searchParams }: PageProps<"/shops/[id]">) {
  const { id } = await params;
  const page = (await searchParams).page;
  const shop = await getShop(id);
  if (!shop?.profile) notFound();
  const { profile, shippingRule, shippingSchedule: schedule } = shop;
  const closed = schedule && closedLabel(schedule, todayInJapan());
  const result = await searchProducts({ shopId: id, page: typeof page === "string" ? page : undefined });
  const products = result?.products ?? [];
  const images = [...new Set(products.flatMap((p) => p.imageUrl || []))].slice(0, 3);

  return (
    <>
      <div className="cover">
        <div>
          <h1>{profile.name}</h1>
          <p className="text">{profile.description}</p>
          {shippingRule && <p className="delivery"><TruckIcon /><span>{shippingLabel(shippingRule)}{shop.shipBy && <><br />いま注文すると、<b>{dateOnlyLabel(shop.shipBy)}までに発送</b></>}</span></p>}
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
          {shippingRule && <div><dt>送料</dt><dd>
            {shippingLabel(shippingRule)}
            {shippingRule.regionalFees.length > 0 && <ul className="fees">
              {regionalFees(shippingRule.regionalFees).map((r) => <li key={String(r.fee)}>{r.fee > 0n ? yen(r.fee) : "無料"}: {r.prefectures}</li>)}
              <li>{shippingRule.flatFeeYen > 0n ? yen(shippingRule.flatFeeYen) : "無料"}: そのほかの都道府県</li>
            </ul>}
          </dd></div>}
          {!!schedule?.leadDays && <div><dt>発送までの日数</dt><dd>注文の翌日から{schedule.leadDays}営業日以内</dd></div>}
          {closed && <div><dt>休業日</dt><dd>{closed}</dd></div>}
        </dl>
      </section>
    </>
  );
}

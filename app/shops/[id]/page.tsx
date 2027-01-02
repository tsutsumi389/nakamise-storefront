import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ShopProfile } from "@nakamise/contracts/seller/v1/seller_service";
import type { CSSProperties, ReactNode } from "react";
import { SearchIcon } from "@/components/icons";
import { JsonLd } from "@/components/json-ld";
import { ProductGrid } from "@/components/product-grid";
import { ShopCover, ShopStories } from "@/components/shop-page";
import { getShop, listProducts, searchProducts } from "@/lib/api";
import { env } from "@/lib/env";
import { shopLd } from "@/lib/json-ld";
import { listedPage } from "@/lib/listed";
import { summaryOf, unlisted } from "@/lib/seo";
import { lookOf, shownSections } from "@/lib/shop-design";
import { closedLabel, regionalFees, listHref, shippingLabel, todayInJapan, yen } from "@/lib/format";

export async function generateMetadata({ params, searchParams }: PageProps<"/shops/[id]">): Promise<Metadata> {
  const { page, q } = await searchParams;
  const shop = await getShop((await params).id);
  const title = shop?.profile?.name;
  // 休止中の店舗と、店舗の中を探した結果は、検索エンジンに出さない。
  if (!shop?.acceptingOrders || (typeof q === "string" && q.trim())) return { title, ...unlisted };
  const { profile, design } = shop;
  return listedPage({
    path: `/shops/${shop.id}${listHref({ page: typeof page === "string" ? page : undefined }).slice(1)}`, title,
    description: summaryOf(profile?.description || design?.tagline), images: [design?.coverImageUrl, design?.logoUrl].filter((u) => !!u) as string[],
  });
}

export default async function ShopPage({ params, searchParams }: PageProps<"/shops/[id]">) {
  const { id } = await params;
  const { page, q: query } = await searchParams;
  // この店舗の中だけを探す言葉。
  const q = typeof query === "string" ? query.trim().slice(0, 100) : "";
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
  // 続きのページと、探しているときは、読み物を出さない。
  const top = first && !q;
  const sections = top ? design?.sections ?? [] : [];
  const [result, picked] = await Promise.all([
    searchProducts({ q: q || undefined, shopId: id, page: first ? undefined : page }),
    listProducts([...new Set(sections.flatMap((s) => s.productIds))]),
  ]);
  const products = result?.products ?? [];
  const stories = shownSections(sections, picked.filter((p) => p.shopId === id));
  const suggested = result?.suggestedQuery;
  const similar = result?.similarProducts ?? [];
  const inShop = (params: Record<string, string | undefined>) => `/shops/${id}${listHref(params).slice(1)}`;
  const photos = [...new Set(products.flatMap((p) => p.imageUrl || []))].slice(0, 3);

  return (
    <div className="shop-page" data-font={look.font} style={look.colors as CSSProperties}>
      {top && <JsonLd data={shopLd(env("PUBLIC_URL"), shop)} />}
      {/* 探しているときは、結果がすぐ見えるように、店舗の名前だけにする。 */}
      {q ? <div className="head"><h1><Link href={`/shops/${id}`}>{profile.name}</Link></h1></div> : <ShopCover shop={shop} look={look} photos={photos} />}
      {top && design?.announcement && <p className="shop-news"><b>お知らせ</b><span className="text">{design.announcement}</span></p>}
      <ShopStories sections={stories} />
      <div className={stories.length > 0 ? "head all-products" : "head"}>
        <div>
          <h2>{q ? `「${q}」の検索結果` : "すべての商品"}</h2>
          {q && result && <p className="sub" role="status">{String(result.total)}件<Link className="link" href={`/shops/${id}`}>すべての商品に戻る</Link></p>}
        </div>
        {(q || products.length > 0) && (
          <Form action={`/shops/${id}`} role="search" aria-label="この店舗の商品" className="search" key={q}>
            <input name="q" type="search" maxLength={100} aria-label="この店舗の中で探す" placeholder="この店舗の中で探す" autoComplete="off" defaultValue={q} />
            <button type="submit" aria-label="この店舗の中で探す"><SearchIcon /></button>
          </Form>
        )}
      </div>
      {products.length > 0 ? (
        <ProductGrid products={products} showShop={false} large={look.large} />
      ) : q ? (
        <>
          <div className="empty short">
            <h2>この店舗には、合う商品が見つかりませんでした</h2>
            {suggested && <p className="suggested">もしかして：<Link href={inShop({ q: suggested })}>{suggested}</Link></p>}
            <div className="choices"><Link className="button quiet" href={listHref({ q })}>すべての店舗から探す</Link></div>
          </div>
          {similar.length > 0 && (
            <section className="similar">
              <div className="head"><h2>{suggested ? `「${suggested}」の商品` : "一部の言葉に合う商品"}</h2></div>
              <ProductGrid products={similar} showShop={false} large={look.large} />
            </section>
          )}
        </>
      ) : (
        <div className="empty"><p>販売中の商品はありません。</p></div>
      )}
      {result?.nextPageToken && (
        <nav className="pages" aria-label="ページ">
          <Link className="button" href={inShop({ q, page: result.nextPageToken })}>次のページ</Link>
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

import type { PublicProduct } from "@nakamise/contracts/catalog/v1/catalog_service";
import type { PublicShop } from "@nakamise/contracts/seller/v1/seller_service";
import { prefectures } from "./checkout.ts";
import { siteName } from "./seo.ts";

// 検索エンジンが読む、商品や店舗の情報（schema.org の JSON-LD）。画面に出ていることだけを書く。
// 項目の決まり: https://developers.google.com/search/docs/appearance/structured-data/merchant-listing

type Json = Record<string, unknown>;
const schema = (type: string) => `https://schema.org/${type}`;
const yen = (n: bigint) => ({ "@type": "MonetaryAmount", value: Number(n), currency: "JPY" });

/** script の中に書ける文字にする。店舗が書いた文に </script> があっても、そこで終わらないようにする。 */
export const jsonLdText = (data: Json) => JSON.stringify({ "@context": "https://schema.org", ...data }).replace(/</g, "\\u003c");

/** いまの場所。最後は、開いている画面。 */
export const breadcrumbs = (site: string, path: { name: string; href: string }[]): Json => ({
  "@type": "BreadcrumbList",
  itemListElement: path.map(({ name, href }, i) => ({ "@type": "ListItem", position: i + 1, name, item: new URL(href, site).href })),
});

/** モールの名前と、返品の決まり。トップだけに出す。 */
export const mall = (site: string): Json => ({
  "@graph": [
    { "@type": "WebSite", name: siteName, url: new URL("/", site).href },
    {
      "@type": "OnlineStore", name: siteName, url: new URL("/", site).href,
      // 注文手続きの画面に出している決まりと同じにする。
      hasMerchantReturnPolicy: {
        "@type": "MerchantReturnPolicy", applicableCountry: "JP", returnPolicyCategory: schema("MerchantReturnFiniteReturnWindow"),
        merchantReturnDays: 14, returnMethod: schema("ReturnByMail"),
      },
    },
  ],
});

export const shopLd = (site: string, { id, profile, design }: PublicShop): Json => ({
  "@type": "OnlineStore", name: profile?.name, url: new URL(`/shops/${id}`, site).href,
  description: profile?.description || undefined, logo: design?.logoUrl || undefined, image: design?.coverImageUrl || undefined,
});

/** 1点だけ買うときの送料と、発送までの日数。送料が同じ都道府県をまとめる。 */
function shippingOf(shop: PublicShop, price: bigint): Json[] | undefined {
  const rule = shop.shippingRule;
  if (!rule) return undefined;
  const lead = shop.shippingSchedule?.leadDays;
  const details = (fee: bigint, regions?: string[]) => ({
    "@type": "OfferShippingDetails", shippingRate: yen(fee),
    shippingDestination: regions
      ? regions.map((addressRegion) => ({ "@type": "DefinedRegion", addressCountry: "JP", addressRegion }))
      : { "@type": "DefinedRegion", addressCountry: "JP" },
    // 届くまでの日数は、運送会社と届け先で変わり、画面にも出していないので書かない。
    deliveryTime: lead ? { "@type": "ShippingDeliveryTime", handlingTime: { "@type": "QuantitativeValue", minValue: 0, maxValue: lead, unitCode: "DAY" } } : undefined,
  });
  if (rule.freeThresholdYen > 0n && price >= rule.freeThresholdYen) return [details(0n)];
  const fees = new Map(rule.regionalFees.map((r) => [r.prefecture, r.feeYen]));
  // 都道府県の番号（ISO 3166-2）は、prefectures の並びと同じ。
  const all = prefectures.map((name, i) => ({ fee: fees.get(name) ?? rule.flatFeeYen, region: String(i + 1).padStart(2, "0") }));
  const groups = [...Map.groupBy(all, (p) => p.fee)];
  return groups.length === 1 ? [details(groups[0]![0])] : groups.map(([fee, list]) => details(fee, list.map((p) => p.region)));
}

type ProductInput = { site: string; product: PublicProduct; shop?: PublicShop; stock: Map<string, bigint>; rating?: { ratingX10: number; count: bigint } };

/** 商品の価格、在庫、送料、評価。種類が2つ以上あれば、種類ごとに書く。販売中の種類がなければ undefined。 */
export function productLd({ site, product, shop, stock, rating }: ProductInput): Json | undefined {
  const { id, content, skus } = product;
  if (!content || skus.length === 0) return undefined;
  const url = new URL(`/products/${id}`, site).href;
  const common = {
    description: content.description || undefined,
    // 写真のテスト中でも、店舗が決めた写真を書く。
    image: content.imageUrls.length > 0 ? content.imageUrls : undefined,
  };
  const aggregateRating = rating && rating.count > 0n ? { "@type": "AggregateRating", ratingValue: rating.ratingX10 / 10, reviewCount: Number(rating.count) } : undefined;
  const offer = (sku: (typeof skus)[number], url: string) => ({
    sku: sku.id,
    offers: {
      "@type": "Offer", url, price: Number(sku.priceYen), priceCurrency: "JPY",
      availability: schema((stock.get(sku.id) ?? 0n) > 0n ? "InStock" : "OutOfStock"),
      seller: shop?.profile && { "@type": "Organization", name: shop.profile.name, url: new URL(`/shops/${shop.id}`, site).href },
      shippingDetails: shop && shippingOf(shop, sku.priceYen),
    },
  });
  if (skus.length === 1) return { "@type": "Product", name: content.name, ...common, aggregateRating, ...offer(skus[0]!, url) };
  return {
    "@type": "ProductGroup", name: content.name, url, productGroupID: id, ...common, aggregateRating,
    hasVariant: skus.map((sku) => ({ "@type": "Product", name: [content.name, sku.name].filter(Boolean).join(" "), ...common, ...offer(sku, `${url}?sku=${sku.id}`) })),
  };
}

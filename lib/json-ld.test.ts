import assert from "node:assert/strict";
import { test } from "node:test";
import { create } from "@bufbuild/protobuf";
import { PublicProductSchema } from "@nakamise/contracts/catalog/v1/catalog_service";
import { PublicShopSchema } from "@nakamise/contracts/seller/v1/seller_service";
import { breadcrumbs, jsonLdText, productLd } from "./json-ld.ts";

const site = "https://shop.example.com";
const shop = create(PublicShopSchema, {
  id: "s", profile: { name: "うつわ堂" }, shippingSchedule: { leadDays: 3 },
  shippingRule: { flatFeeYen: 600n, freeThresholdYen: 5000n, regionalFees: [{ prefecture: "北海道", feeYen: 1200n }, { prefecture: "沖縄県", feeYen: 1200n }] },
});
const product = (...prices: bigint[]) => create(PublicProductSchema, {
  id: "p", shopId: "s", content: { name: "皿", description: "藍の皿です。", imageUrls: ["https://img/1"] },
  skus: prices.map((priceYen, i) => ({ id: `k${i}`, name: prices.length > 1 ? `${i}号` : "", priceYen, active: true })),
});
/** 入れ子の中を、点で区切った名前でたどる。 */
const at = (data: unknown, path: string) => path.split(".").reduce<unknown>((v, k) => (v as Record<string, unknown> | undefined)?.[k], JSON.parse(JSON.stringify(data)));

test("種類が1つの商品", () => {
  const ld = productLd({ site, product: product(3000n), shop, stock: new Map([["k0", 2n]]), rating: { ratingX10: 45, count: 2n } });
  assert.equal(at(ld, "@type"), "Product");
  assert.equal(at(ld, "offers.price"), 3000);
  assert.equal(at(ld, "offers.availability"), "https://schema.org/InStock");
  assert.equal(at(ld, "offers.url"), "https://shop.example.com/products/p");
  assert.equal(at(ld, "offers.seller.name"), "うつわ堂");
  assert.deepEqual(at(ld, "aggregateRating"), { "@type": "AggregateRating", ratingValue: 4.5, reviewCount: 2 });
});

test("種類ごとの価格と在庫", () => {
  const ld = productLd({ site, product: product(3000n, 4000n), shop, stock: new Map([["k0", 0n], ["k1", 1n]]) });
  assert.equal(at(ld, "@type"), "ProductGroup");
  assert.equal(at(ld, "aggregateRating"), undefined);
  assert.equal(at(ld, "hasVariant.0.offers.availability"), "https://schema.org/OutOfStock");
  assert.equal(at(ld, "hasVariant.1.name"), "皿 1号");
  assert.equal(at(ld, "hasVariant.1.offers.url"), "https://shop.example.com/products/p?sku=k1");
});

test("送料", () => {
  const shipping = (price: bigint, s = shop) => at(productLd({ site, product: product(price), shop: s, stock: new Map() }), "offers.shippingDetails") as Record<string, unknown>[];
  const [north, others] = shipping(3000n);
  assert.equal(at(north, "shippingRate.value"), 1200);
  assert.deepEqual((at(north, "shippingDestination") as { addressRegion: string }[]).map((d) => d.addressRegion), ["01", "47"]);
  assert.equal(at(others, "shippingRate.value"), 600);
  assert.equal((at(others, "shippingDestination") as unknown[]).length, 45);
  assert.equal(at(others, "deliveryTime.handlingTime.maxValue"), 3);
  // その商品だけで無料になる額なら、どこへも無料。
  const free = shipping(5000n);
  assert.equal(free.length, 1);
  assert.equal(at(free, "0.shippingRate.value"), 0);
  assert.deepEqual(at(free, "0.shippingDestination"), { "@type": "DefinedRegion", addressCountry: "JP" });
  // 日数を約束しない店舗では、書かない。
  const flat = shipping(3000n, create(PublicShopSchema, { id: "s", shippingRule: { flatFeeYen: 0n } }));
  assert.equal(flat.length, 1);
  assert.equal(at(flat, "0.deliveryTime"), undefined);
});

test("販売中の種類がない商品", () => {
  assert.equal(productLd({ site, product: product(), shop, stock: new Map() }), undefined);
});

test("店舗の文で script を閉じさせない", () => {
  const text = jsonLdText(breadcrumbs(site, [{ name: "</script><script>alert(1)</script>", href: "/" }]));
  assert.ok(!text.includes("<"));
  assert.equal(at(JSON.parse(text), "itemListElement.0.name"), "</script><script>alert(1)</script>");
});

import type { ProductHit } from "@nakamise/contracts/search/v1/search_service";
import Link from "next/link";
import { getShop } from "@/lib/api";
import { lookOf } from "@/lib/shop-design";
import { OptionalImage } from "./optional-image";
import { ProductImage } from "./product-image";
import { ShopLogo } from "./shop-page";

/** 渡した商品を売っている店舗を、メインの画像か、商品の画像をつけて並べる。 */
export async function ShopList({ products }: { products: ProductHit[] }) {
  const ids = [...new Set(products.map((p) => p.shopId))];
  const shops = (await Promise.all(ids.map(getShop))).filter((s) => s !== undefined);
  const trioOf = (shopId: string) => (
    <span className="trio">
      {products.filter((p) => p.shopId === shopId).slice(0, 3).map((p) => (
        <ProductImage key={p.productId} src={p.imageUrl || undefined} alt={p.name} />
      ))}
    </span>
  );
  return (
    <ul className="shops">
      {shops.map((shop) => (
        <li key={shop.id}>
          <Link href={`/shops/${shop.id}`}>
            <span className="shop-name" data-font={lookOf(shop.design).font}><ShopLogo src={shop.design?.logoUrl} /><strong>{shop.profile?.name}</strong></span>
            <p>{shop.design?.tagline || shop.profile?.description}</p>
            {shop.design?.coverImageUrl ? <OptionalImage className="shop-photo" src={shop.design.coverImageUrl} lazy fallback={trioOf(shop.id)} /> : trioOf(shop.id)}
          </Link>
        </li>
      ))}
    </ul>
  );
}

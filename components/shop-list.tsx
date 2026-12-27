import type { ProductHit } from "@nakamise/contracts/search/v1/search_service";
import Link from "next/link";
import { getShop } from "@/lib/api";
import { ProductImage } from "./product-image";

/** 渡した商品を売っている店舗を、商品の画像つきで並べる。 */
export async function ShopList({ products }: { products: ProductHit[] }) {
  const ids = [...new Set(products.map((p) => p.shopId))];
  const shops = (await Promise.all(ids.map(getShop))).filter((s) => s !== undefined);
  return (
    <ul className="shops">
      {shops.map((shop) => (
        <li key={shop.id}>
          <Link href={`/shops/${shop.id}`}>
            <strong>{shop.profile?.name}</strong>
            <p>{shop.profile?.description}</p>
            <span className="trio">
              {products.filter((p) => p.shopId === shop.id).slice(0, 3).map((p) => (
                <ProductImage key={p.productId} src={p.imageUrl || undefined} alt={p.name} />
              ))}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

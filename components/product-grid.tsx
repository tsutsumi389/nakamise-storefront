import type { PublicProduct } from "@nakamise/contracts/catalog/v1/catalog_service";
import Link from "next/link";
import { getShop } from "@/lib/api";
import { priceFrom } from "@/lib/format";
import { ProductImage } from "./product-image";

export async function ProductGrid({ products, showShop = true }: { products: PublicProduct[]; showShop?: boolean }) {
  const ids = showShop ? [...new Set(products.map((p) => p.shopId))] : [];
  const names = new Map(await Promise.all(ids.map(async (id) => [id, (await getShop(id))?.profile?.name] as const)));
  return (
    <ul className="grid">
      {products.map((p, i) => (
        <li key={p.id}>
          <Link href={`/products/${p.id}`}>
            <span className="frame"><ProductImage src={p.content?.imageUrls[0]} alt={p.content?.name ?? ""} eager={i < 4} /></span>
            {showShop && <span className="shop">{names.get(p.shopId)}</span>}
            <span className="name">{p.content?.name}</span>
            <span className="price">{priceFrom(p.skus.map((s) => s.priceYen))}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

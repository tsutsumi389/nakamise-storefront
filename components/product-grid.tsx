import type { ProductHit } from "@nakamise/contracts/search/v1/search_service";
import Link from "next/link";
import { yen } from "@/lib/format";
import { ProductImage } from "./product-image";
import { Stars } from "./stars";

export function ProductGrid({ products, showShop = true }: { products: ProductHit[]; showShop?: boolean }) {
  return (
    <ul className="grid">
      {products.map((p, i) => (
        <li key={p.productId}>
          <Link href={`/products/${p.productId}`}>
            <span className="frame"><ProductImage src={p.imageUrl || undefined} alt={p.name} eager={i < 4} /></span>
            {showShop && <span className="shop">{p.shopName}</span>}
            <span className="name">{p.name}</span>
            <span className="price">{yen(p.minPriceYen)}{p.minPriceYen !== p.maxPriceYen && "から"}{!p.inStock && <small>売り切れ</small>}</span>
            {p.reviewCount > 0n && <Stars ratingX10={p.ratingX10} count={p.reviewCount} />}
          </Link>
        </li>
      ))}
    </ul>
  );
}

import type { ProductHit } from "@nakamise/contracts/search/v1/search_service";
import Link from "next/link";
import { favoriteIds } from "@/lib/favorites";
import { yen } from "@/lib/format";
import { imageTrials } from "@/lib/image-tests";
import { FavoriteHeart } from "./favorite-button";
import { ProductImage } from "./product-image";
import { RecordImage } from "./record-image";
import { Stars } from "./stars";

type Props = { products: ProductHit[]; showShop?: boolean; /** 大きな写真で、少ない列に並べる。 */ large?: boolean; /** 商品のIDごとの、勧める理由。 */ comments?: Map<string, string> };

export async function ProductGrid({ products, showShop = true, large, comments }: Props) {
  const [trials, favorites] = await Promise.all([imageTrials(), favoriteIds()]);
  const tests = new Map(trials.map((t) => [t.productId, t.visit.experimentId]));
  return (
    <ul className={large ? "grid large" : "grid"}>
      {products.map((p, i) => (
        <li key={p.productId}>
          <Link href={`/products/${p.productId}`}>
            <span className="frame"><ProductImage src={p.imageUrl || undefined} alt={p.name} eager={i < 4} /></span>
            {tests.has(p.productId) && <RecordImage test={tests.get(p.productId)} />}
            {showShop && <span className="shop">{p.shopName}</span>}
            <span className="name">{p.name}</span>
            <span className="price">{yen(p.minPriceYen)}{p.minPriceYen !== p.maxPriceYen && "から"}{!p.inStock && <small>売り切れ</small>}</span>
            {p.reviewCount > 0n && <Stars ratingX10={p.ratingX10} count={p.reviewCount} />}
            {comments?.get(p.productId) && <span className="comment">{comments.get(p.productId)}</span>}
          </Link>
          <FavoriteHeart product={p.productId} name={p.name} on={favorites?.has(p.productId) ?? false} member={favorites !== undefined} />
        </li>
      ))}
    </ul>
  );
}

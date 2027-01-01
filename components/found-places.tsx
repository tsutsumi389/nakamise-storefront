import Link from "next/link";
import { optional, suggest } from "@/lib/api";
import { matchFeatures } from "@/lib/feature-match";
import { listFeatures } from "@/lib/features";
import { ProductImage } from "./product-image";

/** 探した言葉に合う特集と店舗。商品の上に出す。なければ何も出さない。 */
export async function FoundPlaces({ q }: { q: string }) {
  const [features, shops] = await Promise.all([
    listFeatures(50),
    // 1文字では、関係のない店舗まで始まりが合ってしまう。
    [...q].length > 1 ? optional(suggest(q).then((r) => r.shops), []) : [],
  ]);
  const found = matchFeatures(features, q).slice(0, 3);
  if (found.length + shops.length === 0) return null;
  return (
    <ul className="places" aria-label="言葉に合う特集と店舗">
      {found.map((f) => (
        <li key={f.id}>
          <Link href={`/features/${f.id}`}>
            <ProductImage src={f.imageUrls[0]} alt="" />
            <span><small>特集</small><strong>{f.title}</strong></span>
          </Link>
        </li>
      ))}
      {shops.map((s) => (
        <li key={s.shopId}><Link href={`/shops/${s.shopId}`}><span><small>店舗</small><strong>{s.name}</strong></span></Link></li>
      ))}
    </ul>
  );
}

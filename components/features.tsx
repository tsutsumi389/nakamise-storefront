import type { FeatureSummary } from "@nakamise/contracts/catalog/v1/feature_service";
import Link from "next/link";
import { listFeatures } from "@/lib/features";
import { lastDay } from "@/lib/format";
import { ProductImage } from "./product-image";

/** トップに出す特集の入口。下の商品が早く見えるよう、低く並べる。特集がなければ何も出さない。 */
export async function FeatureShelf() {
  const features = await listFeatures(6);
  if (features.length === 0) return null;
  return (
    <section className="features-top">
      <div className="head">
        <h2>特集</h2>
        <Link href="/features">特集をすべて見る</Link>
      </div>
      <FeatureList features={features} low />
    </section>
  );
}

/** low では、画像を左に小さく置き、横1列に並べる。 */
export function FeatureList({ features, low }: { features: FeatureSummary[]; low?: boolean }) {
  return (
    <ul className={low ? "features low" : "features"}>
      {features.map((f, i) => (
        <li key={f.id}>
          <Link href={`/features/${f.id}`}>
            <FeatureImages urls={f.imageUrls} eager={i === 0} />
            <span className="feature-text">
              <strong>{f.title}</strong>
              <span>{f.lead}</span>
              {f.endsAt && <small>{lastDay(f.endsAt)}まで</small>}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** 特集の画像。決めた画像がなければ、商品の画像を2枚並べる。飾りなので読み上げない。 */
export function FeatureImages({ urls, eager }: { urls: string[]; eager?: boolean }) {
  const shown = urls.slice(0, 2);
  return (
    <span className="feature-images" aria-hidden="true">
      {shown.map((src) => <ProductImage key={src} src={src} alt="" eager={eager} />)}
    </span>
  );
}

import Link from "next/link";
import { connection } from "next/server";
import { FeatureList } from "@/components/features";
import { listFeatures } from "@/lib/features";
import { listedPage } from "@/lib/listed";

export async function generateMetadata() {
  await connection();
  return listedPage({ path: "/features", title: "特集", description: "季節や目的に合わせて、いろいろな店の品物を選びました。" });
}

export default async function FeaturesPage() {
  await connection(); // 公開中の特集は時刻で変わるので、ビルドのときに作らない
  const features = await listFeatures(50);
  if (features.length === 0) {
    return (
      <div className="empty">
        <h1>いまは特集がありません</h1>
        <p>すべての商品から、好きなものを探せます。</p>
        <Link href="/" className="button">商品を探す</Link>
      </div>
    );
  }
  return (
    <>
      <div className="head"><h1>特集</h1></div>
      <FeatureList features={features} />
    </>
  );
}

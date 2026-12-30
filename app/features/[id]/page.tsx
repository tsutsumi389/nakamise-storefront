import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FeatureImages, FeatureList } from "@/components/features";
import { ProductGrid } from "@/components/product-grid";
import { getFeature, getFeaturePage, listFeatures } from "@/lib/features";
import { lastDay } from "@/lib/format";

export async function generateMetadata({ params }: PageProps<"/features/[id]">): Promise<Metadata> {
  const summary = (await getFeature((await params).id))?.summary;
  return { title: summary?.title, description: summary?.lead };
}

export default async function FeaturePage({ params }: PageProps<"/features/[id]">) {
  const { id } = await params;
  const [page, all] = await Promise.all([getFeaturePage(id), listFeatures(4)]);
  if (!page) notFound();
  const { summary, sections } = page;
  const others = all.filter((f) => f.id !== id).slice(0, 3);
  return (
    <>
      <nav className="crumbs" aria-label="いまの場所"><Link href="/">トップ</Link><Link href="/features">特集</Link></nav>
      <div className="cover feature-cover">
        <div>
          <h1>{summary.title}</h1>
          <p className="text">{summary.lead}</p>
          {summary.endsAt && <p className="sub">{lastDay(summary.endsAt)}まで</p>}
        </div>
        <FeatureImages urls={summary.imageUrls} eager />
      </div>
      {sections.length > 1 && (
        <nav className="chips" aria-label="この特集の中">
          {sections.map((s, i) => <a key={i} href={`#part-${i + 1}`}>{s.heading}</a>)}
        </nav>
      )}
      {sections.map((s, i) => (
        <section key={i} id={`part-${i + 1}`} className="feature-part">
          {s.heading && <h2>{s.heading}</h2>}
          {s.text && <p className="text">{s.text}</p>}
          <ProductGrid products={s.items.map((x) => x.product)} comments={new Map(s.items.map((x) => [x.product.productId, x.comment]))} />
        </section>
      ))}
      {sections.length === 0 && <div className="empty"><p>この特集の商品は、いま販売していません。</p></div>}
      {others.length > 0 && (
        <section>
          <div className="head"><h2>ほかの特集</h2></div>
          <FeatureList features={others} />
        </section>
      )}
    </>
  );
}

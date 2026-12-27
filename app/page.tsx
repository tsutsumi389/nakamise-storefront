import Link from "next/link";
import { Hero } from "@/components/hero";
import { ProductGrid } from "@/components/product-grid";
import { ShopList } from "@/components/shop-list";
import { getCategories, searchProducts } from "@/lib/api";
import { listHref } from "@/lib/format";

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function Home({ searchParams }: PageProps<"/">) {
  const params = await searchParams;
  const q = one(params.q)?.trim().slice(0, 100) || undefined;
  const category = one(params.category) || undefined;
  const page = one(params.page) || undefined;
  const [categories, result] = await Promise.all([
    getCategories(),
    searchProducts({ query: q, categoryId: category, pageToken: page }),
  ]);
  const products = result?.products ?? [];
  const current = categories.find((c) => c.id === category)?.name;
  const heading = q ? `「${q}」の検索結果` : (current ?? "すべての商品");

  const top = !q && !category && !page;
  const images = products.flatMap((p) => p.content?.imageUrls[0] ?? []);

  return (
    <>
      {top && <Hero images={images} />}
      <div className="head">
        {top ? <h2>{heading}</h2> : <h1>{heading}</h1>}
        <nav className="chips" aria-label="カテゴリ">
          <Link href={listHref({ q })} aria-current={category ? undefined : "page"}>すべて</Link>
          {categories.map((c) => (
            <Link key={c.id} href={listHref({ q, category: c.id })} aria-current={c.id === category ? "page" : undefined}>
              {c.name}
            </Link>
          ))}
        </nav>
      </div>
      {products.length > 0 ? (
        <ProductGrid products={products} />
      ) : (
        <div className="empty">
          <p>合う商品が見つかりませんでした。言葉を短くするか、すべての商品から探してください。</p>
          <Link href="/" className="button">すべての商品を見る</Link>
        </div>
      )}
      {(page || result?.nextPageToken) && (
        <nav className="pages" aria-label="ページ">
          {page && <Link className="button quiet" href={listHref({ q, category })}>最初のページ</Link>}
          {result?.nextPageToken && <Link className="button" href={listHref({ q, category, page: result.nextPageToken })}>次のページ</Link>}
        </nav>
      )}
      {top && products.length > 0 && (
        <section>
          <div className="head"><h2>店舗から選ぶ</h2></div>
          <ShopList products={products} />
        </section>
      )}
    </>
  );
}

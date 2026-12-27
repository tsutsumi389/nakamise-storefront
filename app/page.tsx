import Link from "next/link";
import { ProductGrid } from "@/components/product-grid";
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

  return (
    <>
      <nav className="categories" aria-label="カテゴリ">
        <Link href={listHref({ q })} aria-current={category ? undefined : "page"}>すべて</Link>
        {categories.map((c) => (
          <Link key={c.id} href={listHref({ q, category: c.id })} aria-current={c.id === category ? "page" : undefined}>
            {c.name}
          </Link>
        ))}
      </nav>
      <h1>{heading}</h1>
      {products.length > 0 ? (
        <ProductGrid products={products} />
      ) : (
        <p className="empty">
          合う商品が見つかりませんでした。言葉を短くするか、<Link href="/">すべての商品</Link>から探してください。
        </p>
      )}
      {(page || result?.nextPageToken) && (
        <nav className="pages" aria-label="ページ">
          {page && <Link href={listHref({ q, category })}>最初のページ</Link>}
          {result?.nextPageToken && <Link href={listHref({ q, category, page: result.nextPageToken })}>次のページ</Link>}
        </nav>
      )}
    </>
  );
}

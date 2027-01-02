import type { Metadata } from "next";
import Link from "next/link";
import { FeatureShelf } from "@/components/features";
import { Filters } from "@/components/filters";
import { FoundPlaces } from "@/components/found-places";
import { Hero } from "@/components/hero";
import { JsonLd } from "@/components/json-ld";
import { ProductGrid } from "@/components/product-grid";
import { RecordExperiment } from "@/components/record-experiment";
import { RecordSearch } from "@/components/record-search";
import { ShopList } from "@/components/shop-list";
import { ForYouShelf, PopularShelf, ViewedShelf } from "@/components/suggestions";
import { getCategories, searchProducts } from "@/lib/api";
import { env } from "@/lib/env";
import { experimentOn } from "@/lib/experiments";
import { listHref } from "@/lib/format";
import { mall } from "@/lib/json-ld";
import { listedPage } from "@/lib/listed";
import { listPath, titleOf, unlisted } from "@/lib/seo";
import { viewedAsOf, viewedIds } from "@/lib/viewed";
import { activeFilters, canPersonalize, gifts, isFiltered, isNewSearch, noFilters, readSearch, type SearchQuery, searchParams as toParams, sorts } from "@/lib/search";

export async function generateMetadata({ searchParams }: PageProps<"/">): Promise<Metadata> {
  const s = readSearch(await searchParams);
  const path = listPath(s);
  const category = s.category ? (await getCategories()).find((c) => c.id === s.category)?.name : undefined;
  if (!path || (s.category && !category)) return { title: { absolute: titleOf(s.q ? `「${s.q}」の検索結果` : category) }, ...unlisted };
  return listedPage({ path, title: category, description: category ? `${category}の商品を、いろいろな店からまとめて選べます。` : "いろいろな店の品物を、ひとつの場所で見比べて、まとめて注文できるモールです。" });
}

export default async function Home({ searchParams }: PageProps<"/">) {
  const s = readSearch(await searchParams);
  // その人に合わせるかどうかは、ここだけで決める。合わせないときは、見た商品を search に渡さない。
  const viewed = await viewedAsOf(s.seen);
  const search = await experimentOn("search", canPersonalize(s) && viewed.ids.length > 0);
  const personalize = canPersonalize(s) && search.b;
  const liked = personalize ? viewed.ids : [];
  const [categories, result] = await Promise.all([getCategories(), searchProducts({ ...s, liked })]);
  const products = result?.products ?? [];
  // 合う商品が1つもないときに、代わりに見せるもの。
  const suggested = result?.suggestedQuery;
  const similar = result?.similarProducts ?? [];
  const counts = new Map(result?.categories.map((c) => [c.categoryId, c.count]));
  const current = categories.find((c) => c.id === s.category)?.name;
  const heading = s.q ? `「${s.q}」の検索結果` : (current ?? "すべての商品");
  // 条件を変えたら、最初のページに戻す。
  const href = (change: SearchQuery) => listHref(toParams({ ...s, page: undefined, seen: undefined, ...change }));

  const active = activeFilters(s);
  const filtered = isFiltered(s);
  const top = !s.q && !s.category && !s.page && !filtered;
  // 見た商品がない人には、棚の順を変えても、ほとんど同じに見える。
  const home = top ? await experimentOn("home", viewed.ids.length > 0) : undefined;
  const images = products.flatMap((p) => p.imageUrl || []);

  return (
    <>
      {top && <JsonLd data={mall(env("PUBLIC_URL"))} />}
      {products.length === 0 && listPath(s) && <meta name="robots" content="noindex" />}
      {top && <Hero images={images} />}
      {home && <RecordExperiment experiment={home.experiment} />}
      {products.length > 1 && <RecordExperiment experiment={search.experiment} />}
      {home && !home.b && <FeatureShelf />}
      {top && <ViewedShelf />}
      {top && <ForYouShelf />}
      {home?.b && <FeatureShelf />}
      {top && (await viewedIds()).length > 0 && <PopularShelf />}
      <div className="head" id="products">
        <div>
          {top ? <h2>{heading}</h2> : <h1>{heading}</h1>}
          {!top && result && <p className="sub" role="status">{String(result.total)}件</p>}
          {liked.length > 0 && products.length > 1 && <p className="sub">おすすめ順に<Link href="/viewed" className="link">最近見た商品</Link>を使っています</p>}
        </div>
        {/* トップでは、上の帯の下に同じ入口がある。 */}
        {!top && <nav className="chips" aria-label="カテゴリ">
          <Link href={href({ category: undefined })} aria-current={s.category ? undefined : "page"}>すべて</Link>
          {categories.filter((c) => counts.has(c.id) || c.id === s.category).map((c) => (
            <Link key={c.id} href={href({ category: c.id })} aria-current={c.id === s.category ? "page" : undefined}>{c.name}</Link>
          ))}
        </nav>}
      </div>
      {s.q && result && isNewSearch(s) && <RecordSearch q={s.q} />}
      {s.q && !s.page && <FoundPlaces q={s.q} />}
      <Filters value={toParams({ ...s, page: undefined })} sorts={sorts.map(({ key, text }) => ({ key, text }))} gifts={gifts.map(({ key, text }) => ({ key, text }))} active={active.map((a) => ({ text: a.text, href: href(a.without) }))} clear={href(noFilters)} />
      {products.length > 0 ? (
        <ProductGrid products={products} />
      ) : (
        <div className={similar.length > 0 ? "empty short" : "empty"}>
          <h2>合う商品が見つかりませんでした</h2>
          {suggested && <p className="suggested">もしかして：<Link href={href({ q: suggested, category: undefined })}>{suggested}</Link></p>}
          {!suggested && <p>{active.length > 0 ? "絞り込みの条件を外すと、見つかるかもしれません。" : "言葉を短くするか、別の言い方で探してください。"}</p>}
          {similar.length === 0 && <div className="choices">
            {active.length > 0 && <Link href={href(noFilters)} className="button">条件をすべて外す</Link>}
            <Link href="/" className={active.length > 0 ? "button quiet" : "button"}>すべての商品を見る</Link>
          </div>}
          {similar.length === 0 && categories.length > 0 && (
            <nav className="choices" aria-label="カテゴリから探す">
              {categories.map((c) => <Link key={c.id} href={listHref({ category: c.id })} className="button quiet">{c.name}</Link>)}
            </nav>
          )}
        </div>
      )}
      {products.length === 0 && similar.length > 0 && (
        <section className="similar">
          <div className="head"><h2>{suggested ? `「${suggested}」の商品` : "一部の言葉に合う商品"}</h2></div>
          <ProductGrid products={similar} />
        </section>
      )}
      {products.length === 0 && <ForYouShelf />}
      {(s.page || result?.nextPageToken) && (
        <nav className="pages" aria-label="ページ">
          {s.page && <Link className="button quiet" href={href({})}>最初のページ</Link>}
          {result?.nextPageToken && <Link className="button" href={href({ page: result.nextPageToken, seen: personalize ? viewed.seen : undefined })}>次のページ</Link>}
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

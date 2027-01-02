import type { Metadata } from "next";
import Link from "next/link";
import { clearViewed } from "@/app/actions";
import { ProductGrid } from "@/components/product-grid";
import { ForYouShelf } from "@/components/suggestions";
import { unlisted } from "@/lib/seo";
import { listViewed } from "@/lib/viewed";

export const metadata: Metadata = { title: "最近見た商品", ...unlisted };

export default async function ViewedPage() {
  const products = await listViewed();
  if (products.length === 0) {
    return (
      <>
        <div className="empty">
          <h1>最近見た商品はありません</h1>
          <p>商品の画面を開くと、ここに並びます。</p>
          <Link href="/" className="button">商品を探す</Link>
        </div>
        <ForYouShelf />
      </>
    );
  }
  return (
    <>
      <div className="head"><h1>最近見た商品</h1></div>
      <form action={clearViewed} className="notify">
        <p>見た商品は、このブラウザーにだけ90日間残ります。ログアウトしても消えます。</p>
        <button className="link">見た記録を消す</button>
      </form>
      <ProductGrid products={products} />
      <ForYouShelf />
    </>
  );
}

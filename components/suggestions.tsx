import { listRecommended } from "@/lib/api";
import { listViewed, viewedIds } from "@/lib/viewed";
import { Shelf } from "./shelf";

/** 最近見た商品。except は、いま開いている商品。 */
export async function ViewedShelf({ except }: { except?: string }) {
  const products = await listViewed(except);
  return <Shelf title="最近見た商品" products={products.slice(0, 10)} more={{ href: "/viewed", text: "すべて見る" }} />;
}

/** products に近い商品。 */
export async function RecommendedShelf({ title, products }: { title: string; products: string[] }) {
  return products.length > 0 && <Shelf title={title} products={await listRecommended([...new Set(products)])} />;
}

/** 見た商品に近い商品。まだ何も見ていなければ、よく売れている商品。 */
export async function ForYouShelf() {
  const ids = await viewedIds();
  return ids.length > 0 ? <RecommendedShelf title="見た商品に近いもの" products={ids} /> : <PopularShelf />;
}

/** 直近90日によく売れた商品。 */
export async function PopularShelf() {
  return <Shelf title="人気の商品" products={await listRecommended([])} />;
}

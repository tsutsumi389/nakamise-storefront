import "server-only";
import { cache } from "react";
import { listProducts } from "./api";
import { readCookie } from "./session";
import { countViewed, readViewed } from "./viewed-list";

/** このブラウザーで見た商品のID。新しい順。 */
export const viewedIds = cache(async () => readViewed(await readCookie("viewed")));

/** 検索の並べ方に使う、見た商品。続きのページでは、最初のページを開いたときの seen を渡すと、並びが途中で変わらない。 */
export async function viewedAsOf(seen?: number) {
  const cookie = await readCookie("viewed");
  return { ids: readViewed(cookie, seen), seen: seen ?? countViewed(cookie) };
}

/** このブラウザーで見た商品のうち、いま販売しているもの。新しい順。 */
export async function listViewed(except?: string) {
  return listProducts((await viewedIds()).filter((id) => id !== except));
}

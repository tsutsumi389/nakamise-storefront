import "server-only";
import { cache } from "react";
import { listProducts } from "./api";
import { readCookie } from "./session";
import { readViewed } from "./viewed-list";

/** このブラウザーで見た商品のID。新しい順。 */
export const viewedIds = cache(async () => readViewed(await readCookie("viewed")));

/** このブラウザーで見た商品のうち、いま販売しているもの。新しい順。 */
export async function listViewed(except?: string) {
  return listProducts((await viewedIds()).filter((id) => id !== except));
}

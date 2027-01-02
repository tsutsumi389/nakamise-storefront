import { api } from "@/lib/api";
import { env } from "@/lib/env";
import { listHref } from "@/lib/format";
import { sitemap } from "@/lib/sitemap";
import { xml } from "@/lib/xml";

export const dynamic = "force-dynamic";

/** 商品のほかの画面。取れないときは、減った一覧を渡さないように、失敗として返す。 */
export async function GET() {
  const [{ shopIds, categoryIds }, { features }] = await Promise.all([api().search.getSitemap({}), api().features.listPublicFeatures({ limit: 50 })]);
  return xml(sitemap(env("PUBLIC_URL"), [
    "/", ...(features.length > 0 ? ["/features"] : []), ...features.map((f) => `/features/${f.id}`),
    ...categoryIds.map((category) => listHref({ category })), ...shopIds.map((id) => `/shops/${id}`),
  ].map((path) => ({ path }))));
}

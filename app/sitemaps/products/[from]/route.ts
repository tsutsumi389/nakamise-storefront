import { api, orUndefined } from "@/lib/api";
import { env } from "@/lib/env";
import { sitemap } from "@/lib/sitemap";
import { xml } from "@/lib/xml";

/** from の商品から始まる、1つ分の一覧。 */
export async function GET(_: Request, { params }: RouteContext<"/sitemaps/products/[from]">) {
  const res = await orUndefined(api().search.listSitemapProducts({ pageToken: (await params).from }));
  if (!res || res.products.length === 0) return new Response(null, { status: 404 });
  return xml(sitemap(env("PUBLIC_URL"), res.products.map((p) => ({ path: `/products/${p.productId}`, updatedAt: p.updatedAt, image: p.imageUrl }))));
}

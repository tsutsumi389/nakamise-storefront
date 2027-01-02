import { api } from "@/lib/api";
import { env } from "@/lib/env";
import { sitemapIndex } from "@/lib/sitemap";
import { xml } from "@/lib/xml";

export const dynamic = "force-dynamic";

export async function GET() {
  const { productPageTokens } = await api().search.getSitemap({});
  return xml(sitemapIndex(env("PUBLIC_URL"), ["/sitemaps/pages", ...productPageTokens.map((t) => `/sitemaps/products/${t}`)]));
}

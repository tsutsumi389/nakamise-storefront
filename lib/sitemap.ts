// 検索エンジンに、見てほしい画面を伝える XML。決まり: https://www.sitemaps.org/protocol.html

export type Entry = { path: string; updatedAt?: { seconds: bigint }; image?: string };

const escape = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const head = '<?xml version="1.0" encoding="UTF-8"?>\n';
const spaces = 'xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"';

/** 一覧の一覧。1つの一覧に載せられる数に限りがあるので、分けて伝える。 */
export const sitemapIndex = (site: string, paths: string[]) =>
  `${head}<sitemapindex ${spaces}>\n${paths.map((p) => `<sitemap><loc>${escape(new URL(p, site).href)}</loc></sitemap>\n`).join("")}</sitemapindex>\n`;

export const sitemap = (site: string, entries: Entry[]) =>
  `${head}<urlset ${spaces} xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${entries.map((e) =>
    `<url><loc>${escape(new URL(e.path, site).href)}</loc>${
      e.updatedAt ? `<lastmod>${new Date(Number(e.updatedAt.seconds) * 1000).toISOString()}</lastmod>` : ""}${
      e.image ? `<image:image><image:loc>${escape(e.image)}</image:loc></image:image>` : ""}</url>\n`).join("")}</urlset>\n`;

/**
 * 検索エンジンに、読まなくてよい場所を伝える。
 * 画面から送るだけの入口と、どの商品からもつながる、ログインの要る画面。読ませると、商品を読む回数が減り、探された言葉や実験の数も狂う。
 * カートなどの画面は、ここで止めると「結果に出さない」という印も読まれないので、止めない。
 */
export const robots = (site: string) => `User-agent: *
Disallow: /login
Disallow: /searches
Disallow: /suggest
Disallow: /experiments/
Disallow: /viewed/record
Disallow: /orders/return
Disallow: /messages/new
Disallow: /products/*/report

Sitemap: ${new URL("/sitemap.xml", site).href}
`;

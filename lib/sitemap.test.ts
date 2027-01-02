import assert from "node:assert/strict";
import { test } from "node:test";
import { robots, sitemap, sitemapIndex } from "./sitemap.ts";

const site = "https://shop.example.com";

test("一覧の一覧", () => {
  assert.match(sitemapIndex(site, ["/sitemaps/pages"]), /<sitemap><loc>https:\/\/shop\.example\.com\/sitemaps\/pages<\/loc><\/sitemap>/);
});

test("変わった時刻と写真は、分かるときだけ書く", () => {
  const xml = sitemap(site, [{ path: "/products/1", updatedAt: { seconds: 1_798_761_600n }, image: "https://img/?a=1&b=<2>" }, { path: "/?category=c", image: "" }]);
  assert.ok(xml.includes("<url><loc>https://shop.example.com/products/1</loc><lastmod>2027-01-01T00:00:00.000Z</lastmod><image:image><image:loc>https://img/?a=1&#38;b=&#60;2&#62;</image:loc></image:image></url>"));
  assert.ok(xml.includes("<url><loc>https://shop.example.com/?category=c</loc></url>"));
});

test("読まなくてよい場所", () => {
  const text = robots(site);
  assert.ok(text.includes("\nSitemap: https://shop.example.com/sitemap.xml\n"));
  assert.ok(!/Disallow: \/(cart|orders|products\/)?$/m.test(text));
});

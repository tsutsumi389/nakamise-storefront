import assert from "node:assert/strict";
import { test } from "node:test";
import { readSearch } from "./search.ts";
import { listed, listPath, summaryOf } from "./seo.ts";

const site = "https://shop.example.com";

test("説明の文", () => {
  assert.equal(summaryOf(" 藍の\n\n皿です。 "), "藍の 皿です。");
  assert.equal(summaryOf(" \n"), undefined);
  assert.equal(summaryOf("𠮷".repeat(5), 4), "𠮷𠮷𠮷…");
});

test("正式なURLと共有の絵", () => {
  const page = { site, path: "/products/1", title: "皿", shareImage: "/share.png" };
  const m = listed({ ...page, images: ["https://img/1", "https://img/2"] });
  assert.deepEqual(m.title, { absolute: "皿 | 仲見世" });
  assert.equal(m.alternates?.canonical, "https://shop.example.com/products/1");
  assert.deepEqual(m.openGraph?.images, ["https://img/1"]);
  assert.deepEqual(listed(page).openGraph?.images, ["https://shop.example.com/share.png"]);
});

test("一覧の正式なURL", () => {
  const path = (params: Record<string, string>) => listPath(readSearch(params));
  assert.equal(path({ utm_source: "x" }), "/");
  assert.equal(path({ category: "c", page: "24", seen: "3" }), "/?category=c&page=24");
  for (const params of [{ q: "皿" }, { category: "c", sort: "cheap" }, { stock: "1" }, { noshi: "1" }, { max: "3000" }] as Record<string, string>[]) assert.equal(path(params), undefined);
});

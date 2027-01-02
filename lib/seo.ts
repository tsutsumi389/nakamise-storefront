import type { Metadata } from "next";
import { listHref } from "./format.ts";
import { isFiltered, type SearchQuery } from "./search.ts";

export const siteName = "仲見世";

/** ブラウザーのタブと検索結果に出る題。layout の書き方は、トップと同じ場所の画面には効かないので、ここでも使う。 */
export const titleOf = (title?: string) => (title ? `${title} | ${siteName}` : `${siteName} | いろいろな店の品物をまとめて選べるモール`);

/** 本人だけが使う画面や、同じ中身が並ぶ画面に付ける。検索エンジンの結果に出さない。 */
export const unlisted = { robots: { index: false } } satisfies Metadata;

/** 検索エンジンや共有のために、1行の短い文にする。 */
export function summaryOf(text: string | undefined, max = 120): string | undefined {
  const line = text?.replace(/\s+/g, " ").trim();
  if (!line) return undefined;
  const chars = [...line];
  return chars.length > max ? `${chars.slice(0, max - 1).join("")}…` : line;
}

type Listed = { site: string; path: string; title?: string; description?: string; images?: string[]; shareImage: string };

/** 検索エンジンに出す画面の題、説明、正式なURLと、共有したときの見え方。title がなければ、モールの題になる。 */
export function listed({ site, path, title, description, images = [], shareImage }: Listed): Metadata {
  const url = new URL(path, site).href;
  const own = images.slice(0, 1);
  return {
    title: { absolute: titleOf(title) }, description,
    alternates: { canonical: url },
    openGraph: { type: "website", siteName, locale: "ja_JP", url, title: title ?? siteName, description, images: own.length > 0 ? own : [new URL(shareImage, site).href] },
    twitter: { card: "summary_large_image" },
  };
}

/**
 * 商品の一覧の正式なURL。その人だけの並べ方（seen）や、広告が付ける値は落とす。
 * 探した結果と、絞り込みと並べ替えは、組み合わせが限りなくあり、中身も同じなので undefined を返す。
 */
export const listPath = (s: SearchQuery) => (s.q || isFiltered(s) ? undefined : listHref({ category: s.category, page: s.page }));

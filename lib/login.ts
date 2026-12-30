// ログインの、Next.js に依存しない処理。
import { mergeParts, type Part, totalOf } from "./options.ts";

/** 同じ画面の中の戻り先だけを通す。それ以外は最初の画面にする。 */
export function localPath(next: string | null | undefined): string {
  if (!next || !next.startsWith("/") || /[\\\u0000-\u001f]/.test(next)) return "/";
  const base = "http://local.invalid";
  try {
    const url = new URL(next, base);
    return url.origin === base ? url.pathname + url.search : "/";
  } catch {
    return "/";
  }
}

type Line = { skuId: string; parts: Part[] };

/**
 * ログイン前のカートを会員のカートに合わせるときに、入れ直す商品。
 * 同じ商品は、選んだことごとに多い方の数にする。途中で失敗してやり直しても、数は増えない。
 */
export function linesToMerge(guest: Line[], member: Line[]): Line[] {
  const has = new Map(member.map((l) => [l.skuId, l.parts]));
  return guest.map((l) => ({ skuId: l.skuId, parts: mergeParts(l.parts, has.get(l.skuId) ?? []) })).filter((l) => totalOf(l.parts) > totalOf(has.get(l.skuId) ?? []));
}

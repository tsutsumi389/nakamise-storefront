// ログインの仕組みができるまで、お客さまのトークンをサーバー側で用意する。
// どちらも会員と同じ種類で取得するので、店舗や運営の操作はできない。

type Cached = { token: string; expiresAt: number };

const cache = new Map<string, Promise<Cached>>();

const refreshBefore = 60_000;
const maxCached = 1_000;

function expiryOf(token: string): number {
  const payload = token.split(".")[1];
  if (!payload) throw new Error("トークンの形式が正しくありません");
  const { exp } = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { exp?: number };
  if (!exp) throw new Error("トークンに期限がありません");
  return exp * 1000;
}

async function fetchToken(url: string): Promise<Cached> {
  const res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(5_000) });
  if (!res.ok) throw new Error(`トークンを取得できませんでした: ${res.status}`);
  const token = (await res.text()).trim();
  return { token, expiresAt: expiryOf(token) };
}

/** 期限の近いトークンは取り直す。同時に呼ばれても、取得は1回にまとめる。 */
async function tokenFrom(url: string, now: number): Promise<string> {
  const known = cache.get(url);
  if (known) {
    const current = await known.catch(() => undefined);
    if (current && current.expiresAt - refreshBefore > now) {
      cache.delete(url); // 最近使った順に並べ直す
      cache.set(url, known);
      return current.token;
    }
  }
  const next = fetchToken(url);
  cache.set(url, next);
  for (const oldest of cache.keys()) {
    if (cache.size <= maxCached) break;
    cache.delete(oldest);
  }
  try {
    return (await next).token;
  } catch (e) {
    if (cache.get(url) === next) cache.delete(url);
    throw e;
  }
}

function env(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`環境変数 ${name} が設定されていません`);
  return v;
}

/** 商品を見るための、全員で共通のトークン。 */
export const guestToken = (now = Date.now()) => tokenFrom(env("GUEST_TOKEN_URL"), now);

/** カートと注文のための、ブラウザーごとのトークン。 */
export function visitorToken(visitorId: string, now = Date.now()): Promise<string> {
  const url = new URL(env("VISITOR_TOKEN_URL"));
  url.searchParams.set("sub", `visitor-${visitorId}`);
  return tokenFrom(url.href, now);
}

/** 拒否されたトークンを捨てる。発行元の鍵が変わったときに使う。 */
export function forgetTokens() {
  cache.clear();
}

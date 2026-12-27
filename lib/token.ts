// お客さまがログインする前に、商品を見るためのトークンを用意する。
// 会員と同じ種類で取得するので、店舗や運営の操作はできない。

type Cached = { token: string; expiresAt: number };

let cached: Promise<Cached> | undefined;

const refreshBefore = 60_000;

function expiryOf(token: string): number {
  const payload = token.split(".")[1];
  if (!payload) throw new Error("トークンの形式が正しくありません");
  const { exp } = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { exp?: number };
  if (!exp) throw new Error("トークンに期限がありません");
  return exp * 1000;
}

async function fetchToken(): Promise<Cached> {
  const url = process.env.GUEST_TOKEN_URL;
  if (!url) throw new Error("環境変数 GUEST_TOKEN_URL が設定されていません");
  const res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(5_000) });
  if (!res.ok) throw new Error(`トークンを取得できませんでした: ${res.status}`);
  const token = (await res.text()).trim();
  return { token, expiresAt: expiryOf(token) };
}

/** 期限の近いトークンは取り直す。同時に呼ばれても、取得は1回にまとめる。 */
export async function guestToken(now = Date.now()): Promise<string> {
  if (cached) {
    const current = await cached.catch(() => undefined);
    if (current && current.expiresAt - refreshBefore > now) return current.token;
  }
  const next = fetchToken();
  cached = next;
  try {
    return (await next).token;
  } catch (e) {
    if (cached === next) cached = undefined;
    throw e;
  }
}

/** 拒否されたトークンを捨てる。発行元の鍵が変わったときに使う。 */
export function forgetToken() {
  cached = undefined;
}

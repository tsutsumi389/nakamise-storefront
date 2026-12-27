import "server-only";
import { type Interceptor, createClient } from "@connectrpc/connect";
import { createConnectTransport } from "@connectrpc/connect-node";
import { type AccessToken, LoginService, type Viewer } from "@nakamise/contracts/identity/v1/login_service";
import { randomUUID } from "node:crypto";
import { env } from "./env";
import { type Issued, tokenCache } from "./token";

function connect() {
  const credentials = `Basic ${Buffer.from(`storefront:${env("CLIENT_SECRET")}`).toString("base64")}`;
  const authenticate: Interceptor = (next) => (req) => {
    req.header.set("Authorization", credentials);
    return next(req);
  };
  return createClient(LoginService, createConnectTransport({ baseUrl: env("IDENTITY_URL"), httpVersion: "1.1", interceptors: [authenticate], defaultTimeoutMs: 10_000 }));
}

let shared: ReturnType<typeof connect> | undefined;
export const identity = () => (shared ??= connect());

function issued<T>(t: AccessToken | undefined, extra: T): Issued<T> {
  if (!t?.expiresAt) throw new Error("identity がトークンを返しませんでした");
  return { token: t.value, expiresAt: Number(t.expiresAt.seconds) * 1000, extra };
}

/** ログイン前の人のトークン。ブラウザーごとの番号で分ける。 */
export const guestTokens = tokenCache(async (guestId) => issued((await identity().issueGuestToken({ guestId })).accessToken, undefined));

/** 会員のトークン。ログインを続けるための値で分ける。 */
export const memberTokens = tokenCache<Viewer | undefined>(async (sessionToken) => {
  const res = await identity().issueToken({ sessionToken });
  return issued(res.accessToken, res.viewer);
});

/** 商品を見るときに使う、全員で共通の番号。カートには使わない。 */
export const browsing = randomUUID();

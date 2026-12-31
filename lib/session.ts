import "server-only";
import { Code, ConnectError } from "@connectrpc/connect";
import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { cache } from "react";
import { env } from "./env";
import { memberTokens } from "./identity";

// viewed と trial のほかは、知っている人が本人として扱われる。スクリプトから読めない Cookie にだけ入れる。
//   session: ログインを続けるための値
//   guest:   ログイン前のカートの持ち主を見分ける、ブラウザーごとの番号
//   login:   ログイン画面へ行っている間だけ使う値
//   trial:   実験（A/Bテスト）で、どちらを見せるかを決めるブラウザーごとの番号。実験の間だけ作り、サービスには実験ごとに変えた値だけを送る
//   viewed:  最近見た商品のID。会員の番号とは結び付けず、サービスにも保存しない
type Name = "session" | "guest" | "login" | "trial" | "viewed";

const day = 24 * 60 * 60;
const maxAge: Record<Name, number> = { session: 180 * day, guest: 180 * day, login: 10 * 60, trial: 90 * day, viewed: 90 * day }; // session の実際の期限は identity が決める
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

const secure = () => env("PUBLIC_URL").startsWith("https:");
const cookieName = (name: Name) => `${secure() ? "__Host-" : ""}storefront-${name}`;

export const readCookie = async (name: Name) => (await cookies()).get(cookieName(name))?.value;

/** Server Action と Route Handler の中だけで呼べる。空の文字を渡すと消す。 */
export async function setCookie(name: Name, value: string) {
  (await cookies()).set(cookieName(name), value, { httpOnly: true, sameSite: "lax", secure: secure(), path: "/", maxAge: value ? maxAge[name] : 0 });
}

/** ログインしている会員。ログインしていないか、切れていれば undefined。 */
export const getMember = cache(async () => {
  const session = await readCookie("session");
  if (!session) return undefined;
  try {
    const { token, extra } = await memberTokens.get(session);
    return { session, token, name: extra?.name ?? "" };
  } catch (e) {
    if (ConnectError.from(e).code === Code.Unauthenticated) return undefined;
    throw e;
  }
});

/** まだ何もカートに入れていなければ undefined。 */
export async function readGuest(): Promise<string | undefined> {
  const v = await readCookie("guest");
  return v && uuid.test(v) ? v : undefined;
}

/** 実験の番号。まだなければ undefined。 */
export async function readTrial(): Promise<string | undefined> {
  const v = await readCookie("trial");
  return v && uuid.test(v) ? v : undefined;
}

/** 番号がなければ作る。Server Action の中だけで呼べる。 */
export async function ensureGuest(): Promise<string> {
  const v = (await readGuest()) ?? randomUUID();
  await setCookie("guest", v);
  return v;
}

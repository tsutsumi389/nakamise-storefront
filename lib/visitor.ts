import "server-only";
import { randomUUID } from "node:crypto";
import { cookies, headers } from "next/headers";
import { cache } from "react";

// ログインができるまで、カートと注文の持ち主をブラウザーごとの番号で見分ける。
// 番号を知っている人は注文を見られるので、スクリプトから読めない Cookie にだけ入れる。
const name = "visitor";
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

/** まだ何もカートに入れていなければ undefined。 */
export const readVisitor = cache(async (): Promise<string | undefined> => {
  const v = (await cookies()).get(name)?.value;
  return v && uuid.test(v) ? v : undefined;
});

/** 番号がなければ作る。Server Action の中だけで呼べる。 */
export async function ensureVisitor(): Promise<string> {
  const v = (await readVisitor()) ?? randomUUID();
  (await cookies()).set(name, v, {
    httpOnly: true, sameSite: "lax", secure: (await origin()).startsWith("https:"), path: "/", maxAge: 180 * 24 * 60 * 60,
  });
  return v;
}

/** お客さまが開いている画面のURLの先頭。 */
export async function origin(): Promise<string> {
  const h = await headers();
  return `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`;
}

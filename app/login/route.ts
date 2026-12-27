import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { env } from "@/lib/env";
import { identity } from "@/lib/identity";
import { localPath } from "@/lib/login";
import { setCookie } from "@/lib/session";

/** ログインを始める。next に戻り先、register=1 で会員登録の画面。 */
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  // ログイン画面からは PUBLIC_URL に戻る。別の名前で開いていると Cookie が届かないので、先に移る。
  if (req.headers.get("host") !== new URL(env("PUBLIC_URL")).host && !q.has("moved")) {
    q.set("moved", "1");
    redirect(`${env("PUBLIC_URL")}/login?${q}`);
  }
  const started = await identity().startLogin({ register: q.get("register") === "1" })
    .catch((e: unknown) => { console.error(e); return undefined; });
  if (!started) redirect("/login/failed");
  await setCookie("login", `${started.loginToken}.${localPath(q.get("next"))}`);
  redirect(started.authorizationUrl);
}

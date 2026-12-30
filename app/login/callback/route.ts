import { Code, ConnectError } from "@connectrpc/connect";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { identity } from "@/lib/identity";
import { localPath } from "@/lib/login";
import { moveCart } from "@/lib/orders";
import { readCookie, readGuest, setCookie } from "@/lib/session";

/** ログイン画面からの戻り先。 */
export async function GET(req: NextRequest) {
  const [, loginToken = "", next] = /^([^.]+)\.(.*)$/.exec((await readCookie("login")) ?? "") ?? [];
  await setCookie("login", "");
  const q = req.nextUrl.searchParams;
  const code = q.get("code");
  if (!loginToken || !code) redirect("/login/failed");
  const done = await identity().completeLogin({ loginToken, code, state: q.get("state") ?? "" }).catch((e: unknown) => {
    if (ConnectError.from(e).code !== Code.Unauthenticated) console.error(e);
    return undefined;
  });
  if (done?.secondFactor) {
    // すべての端末からログアウトしたか、パスワードを変えた後は、もう一度パスワードから確かめる。
    await setCookie("login", `${done.secondFactor.loginToken}.${localPath(next)}`);
    redirect(done.secondFactor.authorizationUrl);
  }
  if (!done?.accessToken) redirect("/login/failed");
  await setCookie("session", done.sessionToken);
  const guest = await readGuest();
  if (guest) {
    try {
      await moveCart(guest, done.accessToken.value);
      await setCookie("guest", "");
    } catch (e) {
      console.error(e); // ログインは続ける。残した番号で、次のログインのときにやり直す
    }
  }
  redirect(localPath(next));
}

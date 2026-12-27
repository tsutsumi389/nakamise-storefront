import Link from "next/link";
import { logout } from "@/app/actions";
import { getMember } from "@/lib/session";
import { LoginLink } from "./login-link";

/** 上の帯の、会員のリンク。identity につながらなくても、画面全体は止めない。 */
export async function AccountLinks() {
  const member = await getMember().catch((e: unknown) => { console.error(e); return undefined; });
  if (!member) return <LoginLink />;
  return (
    <>
      <Link href="/orders">注文履歴</Link>
      <form action={logout}><button type="submit">ログアウト</button></form>
    </>
  );
}

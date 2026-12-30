import { logout } from "@/app/actions";
import { getMember } from "@/lib/session";
import { hasUnread } from "@/lib/support";
import { AccountMenu } from "./account-menu";
import { LoginLink } from "./login-link";

/** 上の帯の、会員のリンク。identity につながらなくても、画面全体は止めない。 */
export async function AccountLinks() {
  const member = await getMember().catch((e: unknown) => { console.error(e); return undefined; });
  if (!member) return <LoginLink />;
  return (
    <AccountMenu name={member.name} unread={await hasUnread()}>
      <form action={logout}>
        <button type="submit">ログアウト</button>
        <button type="submit" name="everywhere">すべての端末からログアウト</button>
      </form>
    </AccountMenu>
  );
}

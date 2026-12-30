import Link from "next/link";

export const accountLinks = [["/orders", "注文履歴"], ["/favorites", "お気に入り"], ["/messages", "メッセージ"], ["/points", "ポイント"], ["/addresses", "届け先"]] as const;

/** 会員の画面どうしを行き来するメニュー。 */
export function AccountNav({ current }: { current: (typeof accountLinks)[number][0] }) {
  return (
    <nav className="chips account" aria-label="会員のメニュー">
      {accountLinks.map(([href, text]) => <Link key={href} href={href} aria-current={href === current ? "page" : undefined}>{text}</Link>)}
    </nav>
  );
}

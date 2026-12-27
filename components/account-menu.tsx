"use client";

import Link from "next/link";
import { type ReactNode, useEffect, useRef } from "react";
import { PersonIcon } from "./icons";

const links = [["/orders", "注文履歴"], ["/messages", "メッセージ"], ["/points", "ポイント"], ["/addresses", "届け先"]] as const;

/** 会員のメニュー。外を押すか、Esc を押すと閉じる。 */
export function AccountMenu({ name, unread, children }: { name: string; unread: boolean; children: ReactNode }) {
  const menu = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const close = () => { if (menu.current) menu.current.open = false; };
    const outside = (e: Event) => { if (!menu.current?.contains(e.target as Node)) close(); };
    const escape = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || !menu.current?.open) return;
      close();
      menu.current.querySelector("summary")?.focus();
    };
    document.addEventListener("click", outside);
    document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("click", outside); document.removeEventListener("keydown", escape); };
  }, []);
  return (
    <details className="menu" ref={menu}>
      <summary aria-label={`会員のメニュー${unread ? "（新しいメッセージがあります）" : ""}`} data-unread={unread || undefined}><PersonIcon /></summary>
      <div>
        {name && <p className="sub">{name} さま</p>}
        {links.map(([href, text]) => (
          <Link key={href} href={href} onClick={() => { if (menu.current) menu.current.open = false; }}>
            {text}{href === "/messages" && unread && <span className="new">新着</span>}
          </Link>
        ))}
        {children}
      </div>
    </details>
  );
}

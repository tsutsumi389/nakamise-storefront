"use client";

import { usePathname } from "next/navigation";
import { PersonIcon } from "./icons";

/** 終わったら、いま見ている画面に戻る。/login は先読みさせないため、Link を使わない。 */
export function LoginLink() {
  return <a href={`/login?next=${encodeURIComponent(usePathname())}`} className="login-link"><PersonIcon /><span className="caption">ログイン</span></a>;
}

"use client";

import { usePathname } from "next/navigation";

/** 終わったら、いま見ている画面に戻る。/login は先読みさせないため、Link を使わない。 */
export function LoginLink() {
  return <a href={`/login?next=${encodeURIComponent(usePathname())}`}>ログイン</a>;
}

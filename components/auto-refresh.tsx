"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** 結果を待つ間、間隔を空けながら画面を更新する。長引いたら止め、手で更新してもらう。 */
export function AutoRefresh() {
  const router = useRouter();
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let wait = 2_000;
    const next = () => {
      timer = setTimeout(() => {
        router.refresh();
        wait *= 1.5;
        if (wait < 60_000) next();
      }, wait);
    };
    next();
    return () => clearTimeout(timer);
  }, [router]);
  return null;
}

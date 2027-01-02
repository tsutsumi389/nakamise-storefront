"use client";

import { useEffect } from "react";

// 条件を変えて戻ったときに、同じ言葉を数え直さない。画面を読み直すまで覚える。
const sent = new Set<string>();

/** 探した言葉を数えてもらう。だれが探したかは送らない。 */
export function RecordSearch({ q }: { q: string }) {
  useEffect(() => {
    if (sent.has(q)) return;
    sent.add(q);
    fetch("/searches", { method: "POST", body: q, keepalive: true }).catch(() => {});
  }, [q]);
  return null;
}

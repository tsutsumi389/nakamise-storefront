"use client";

import { useEffect, useRef } from "react";

const waiting = new Set<string>();
const sent = new Set<string>();
let timer: number | undefined;
let sending: Promise<unknown> = Promise.resolve();

/** 溜めておいた「見た」を送る。送り終わるまで待てる。 */
export function sendSeen(): Promise<unknown> {
  window.clearTimeout(timer);
  timer = undefined;
  if (waiting.size > 0) {
    const body = [...waiting].join(".");
    waiting.clear();
    const now = fetch("/experiments/images", { method: "POST", body, keepalive: true }).catch(() => {});
    sending = Promise.all([sending, now]);
  }
  return sending;
}

/** 写真のテストをしている商品が、画面の中に入ったら知らせる。どちらの写真を見せたかは、サーバーが確かめる。 */
export function RecordImage({ test }: { test: string | undefined }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const card = ref.current?.closest("li");
    if (!card || !test || sent.has(test)) return;
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      observer.disconnect();
      if (sent.has(test)) return;
      sent.add(test);
      waiting.add(test);
      timer ??= window.setTimeout(() => void sendSeen(), 300);
    }, { threshold: 0.5 });
    observer.observe(card);
    window.addEventListener("pagehide", sendSeen);
    return () => { observer.disconnect(); window.removeEventListener("pagehide", sendSeen); };
  }, [test]);
  return <span ref={ref} hidden />;
}

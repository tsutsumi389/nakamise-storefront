"use client";

import { useEffect } from "react";
import { sendSeen } from "./record-image";

/** 商品の画面を開いたことを覚える。リンクの先読みでは動かないよう、画面が出てから送る。 */
export function RecordView({ product }: { product: string }) {
  useEffect(() => {
    // 覚えられなくても、買い物には困らない。
    // 一覧で見たことを先に残す。順番が逆になると、開いたことが数えられない。
    void sendSeen().finally(() => fetch("/viewed/record", { method: "POST", body: product, keepalive: true }).catch(() => {}));
  }, [product]);
  return null;
}

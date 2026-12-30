"use client";

import { useEffect } from "react";

/** 商品の画面を開いたことを覚える。リンクの先読みでは動かないよう、画面が出てから送る。 */
export function RecordView({ product }: { product: string }) {
  useEffect(() => {
    // 覚えられなくても、買い物には困らない。
    fetch("/viewed/record", { method: "POST", body: product, keepalive: true }).catch(() => {});
  }, [product]);
  return null;
}

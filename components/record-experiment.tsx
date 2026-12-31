"use client";

import { useEffect } from "react";

/** 実験の画面を見たことを知らせる。どちらを見せたかは、サーバーが確かめる。 */
export function RecordExperiment({ experiment }: { experiment: string | undefined }) {
  useEffect(() => {
    if (experiment) fetch("/experiments/record", { method: "POST", body: experiment, keepalive: true }).catch(() => {});
  }, [experiment]);
  return null;
}

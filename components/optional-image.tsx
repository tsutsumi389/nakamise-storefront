"use client";

import { type ReactNode, useState } from "react";

type Props = { src: string; className?: string; size?: number; lazy?: boolean; /** 読み込めないときに、代わりに出すもの。 */ fallback?: ReactNode };

/** 店舗が決めたURLの、飾りの画像。URLが切れていたら、空白を残さずに取り除く。 */
export function OptionalImage({ src, className, size, lazy, fallback }: Props) {
  const [broken, setBroken] = useState<string>();
  if (broken === src) return fallback;
  return (
    <img className={className} src={src} alt="" width={size} height={size} loading={lazy ? "lazy" : undefined} onError={() => setBroken(src)}
      // この部品が動き出す前に失敗していると、onError は呼ばれない。
      ref={(img) => { if (img?.complete && img.naturalWidth === 0) setBroken(src); }} />
  );
}

"use client";

import { useRef, useState } from "react";
import { ProductImage } from "./product-image";

/** 商品の写真。1枚ずつ横に送って見る。PCでは、下の小さな写真からも選べる。 */
export function Photos({ name, urls }: { name: string; urls: string[] }) {
  const strip = useRef<HTMLDivElement>(null);
  const [now, setNow] = useState(0);
  const altOf = (i: number) => (i === 0 ? name : `${name}（${i + 1}枚目）`);
  if (urls.length < 2) return <div className="photos"><div className="strip"><ProductImage src={urls[0]} alt={name} eager /></div></div>;
  return (
    <div className="photos">
      {/* キーボードでも横に送れるよう、選べるようにする。 */}
      <div className="strip" ref={strip} role="group" aria-label={`商品の写真（${urls.length}枚）`} tabIndex={0}
        onScroll={(e) => setNow(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
        {urls.map((url, i) => <ProductImage key={url} src={url} alt={altOf(i)} eager={i === 0} />)}
      </div>
      <p className="nth" aria-hidden="true">{now + 1} / {urls.length}</p>
      <ul className="picks">
        {urls.map((url, i) => (
          <li key={url}>
            <button type="button" aria-label={`${i + 1}枚目の写真を見る`} aria-current={i === now || undefined}
              onClick={() => strip.current?.scrollTo({ left: i * strip.current.clientWidth })}>
              <ProductImage src={url} alt="" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

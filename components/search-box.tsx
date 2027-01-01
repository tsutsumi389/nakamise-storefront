"use client";

import Form from "next/form";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { type KeyboardEvent, useEffect, useId, useRef, useState } from "react";
import { type Choice, moved } from "@/lib/suggest-list";
import { SearchIcon } from "./icons";
import { ProductImage } from "./product-image";

/** 上の帯の検索欄。探した言葉を残し、言い直せるようにする。 */
export function SearchBox() {
  const params = useSearchParams();
  // 店舗のページの q は、その店舗の中だけを探す言葉なので、ここには出さない。
  const q = (usePathname() === "/" && params.get("q")) || "";
  // 画面が変わったら、候補を閉じて、入力も新しい条件に揃える。
  return <SearchBoxView q={q} key={params.toString()} />;
}

const kinds = { query: "言葉", category: "カテゴリ", shop: "店舗", product: "商品" };
/** 入力が止まってから、候補を取りに行くまでの時間。 */
const wait = 150;

export function SearchBoxView({ q }: { q: string }) {
  const router = useRouter();
  const list = useId();
  const [typed, setTyped] = useState(q);
  const [choices, setChoices] = useState<Choice[]>([]);
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState(-1);
  const asking = useRef<AbortController>(undefined);

  // 入力するたびに前の問い合わせをやめ、古い候補が後から出ないようにする。
  const ask = (text: string) => {
    asking.current?.abort();
    setAt(-1);
    const now = new AbortController();
    asking.current = now;
    if (!text.trim()) return setChoices([]);
    setTimeout(async () => {
      if (now.signal.aborted) return;
      try {
        const res = await fetch(`/suggest?${new URLSearchParams({ q: text.trim() })}`, { signal: now.signal });
        const next: Choice[] = res.ok ? await res.json() : [];
        if (!now.signal.aborted) setChoices(next);
      } catch {
        // 候補は飾りなので、取れなければ出さない。
        if (!now.signal.aborted) setChoices([]);
      }
    }, wait);
  };
  useEffect(() => () => asking.current?.abort(), []);

  const close = () => {
    asking.current?.abort();
    setOpen(false);
    setAt(-1);
  };
  const go = (c: Choice) => {
    if (c.kind === "query") setTyped(c.text);
    close();
    router.push(c.href);
  };
  const shown = open && choices.length > 0;
  const onKeyDown = (e: KeyboardEvent) => {
    // かな漢字変換の途中のキーは、変換のために使われている。
    if (e.nativeEvent.isComposing || !shown) return;
    const chosen = choices[at];
    if (e.key === "ArrowDown" || e.key === "ArrowUp") setAt(moved(at, e.key === "ArrowDown" ? 1 : -1, choices.length));
    else if (e.key === "Escape") close();
    else if (e.key === "Enter" && chosen) go(chosen);
    else return;
    e.preventDefault();
  };

  return (
    <Form action="/" role="search" className="search" onSubmit={close} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) close(); }}>
      <label htmlFor="q" className="hidden">商品名で探す</label>
      <input
        id="q" name="q" type="search" maxLength={100} placeholder="商品名で探す" autoComplete="off" value={typed}
        role="combobox" aria-expanded={shown} aria-controls={list} aria-autocomplete="list" aria-activedescendant={shown && at >= 0 ? `${list}-${at}` : undefined}
        onChange={(e) => { setTyped(e.target.value); setOpen(true); ask(e.target.value); }} onKeyDown={onKeyDown}
      />
      <button type="submit" aria-label="探す"><SearchIcon /></button>
      <ul id={list} role="listbox" aria-label="候補" className="choices-list" hidden={!shown}>
        {choices.map((c, i) => (
          // 押したときに検索欄から離れて、候補が先に閉じないようにする。
          <li key={c.href} id={`${list}-${i}`} role="option" aria-selected={i === at} data-kind={c.kind} onMouseDown={(e) => e.preventDefault()} onClick={() => go(c)}>
            {c.kind === "product" ? <ProductImage src={c.image || undefined} alt="" eager /> : c.kind === "query" ? <SearchIcon /> : <span className="tag">{kinds[c.kind]}</span>}
            <span className="name">{c.text}</span>
            {c.price && <span className="price">{c.price}</span>}
          </li>
        ))}
      </ul>
    </Form>
  );
}

"use client";

import Form from "next/form";
import { useSearchParams } from "next/navigation";
import { SearchIcon } from "./icons";

/** 上の帯の検索欄。探した言葉を残し、言い直せるようにする。 */
export function SearchBox() {
  return <SearchBoxView q={useSearchParams().get("q") ?? ""} />;
}

export function SearchBoxView({ q }: { q: string }) {
  return (
    <Form action="/" role="search" className="search">
      <label htmlFor="q" className="hidden">商品名で探す</label>
      <input id="q" name="q" type="search" maxLength={100} placeholder="商品名で探す" defaultValue={q} key={q} />
      <button type="submit" aria-label="探す"><SearchIcon /></button>
    </Form>
  );
}

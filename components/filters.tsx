"use client";

import Form from "next/form";
import Link from "next/link";

export type FilterValues = { q?: string; category?: string; sort?: string; min?: string; max?: string; stock?: string; rating?: string; engraving?: string; noshi?: string };
type Props = { value: FilterValues; sorts: { key: string; text: string }[]; gifts: { key: "engraving" | "noshi"; text: string }[]; active: { text: string; href: string }[]; clear?: string };

/** 絞り込みと並べ替え。並べ替えは、選ぶとすぐに反映する。 */
export function Filters({ value, sorts, gifts, active, clear }: Props) {
  return (
    <Form action="/" className="filters" key={JSON.stringify(value)}>
      {value.q && <input type="hidden" name="q" value={value.q} />}
      {value.category && <input type="hidden" name="category" value={value.category} />}
      <details>
        <summary>絞り込む{active.length > 0 && <span className="hidden">（{active.length}件の条件を使っています）</span>}</summary>
        <div className="filter">
          <fieldset className="plain">
            <legend>価格</legend>
            <span className="range">
              <input name="min" inputMode="numeric" pattern="[0-9]*" maxLength={9} defaultValue={value.min} aria-label="下限の価格" placeholder="下限" />
              <span>円から</span>
              <input name="max" inputMode="numeric" pattern="[0-9]*" maxLength={9} defaultValue={value.max} aria-label="上限の価格" placeholder="上限" />
              <span>円</span>
            </span>
          </fieldset>
          <div className="field">
            <label htmlFor="rating">評価</label>
            <select id="rating" name="rating" defaultValue={value.rating ?? ""}>
              <option value="">すべて</option>
              <option value="30">3.0以上</option>
              <option value="40">4.0以上</option>
              <option value="45">4.5以上</option>
            </select>
          </div>
          <label className="check"><input type="checkbox" name="stock" value="1" defaultChecked={value.stock === "1"} />在庫があるものだけ</label>
          <fieldset className="plain">
            <legend>贈り物</legend>
            <span className="row">
              {gifts.map((g) => <label key={g.key} className="check"><input type="checkbox" name={g.key} value="1" defaultChecked={value[g.key] === "1"} />{g.text}</label>)}
            </span>
          </fieldset>
          <div className="row">
            <button type="submit" className="button">この条件で探す</button>
          </div>
        </div>
      </details>
      {active.length > 0 && (
        <ul className="active" aria-label="使っている条件">
          {active.map((a) => <li key={a.text}><Link href={a.href} aria-label={`「${a.text}」を外す`}>{a.text}<span aria-hidden="true">×</span></Link></li>)}
          {clear && active.length > 1 && <li><Link href={clear} className="link">すべて外す</Link></li>}
        </ul>
      )}
      <label className="sort">
        <span className="hidden">並べ替え</span>
        <select name="sort" defaultValue={value.sort ?? ""} onChange={(e) => e.currentTarget.form?.requestSubmit()}>
          {sorts.map((s) => <option key={s.key} value={s.key}>{s.text}</option>)}
        </select>
      </label>
    </Form>
  );
}

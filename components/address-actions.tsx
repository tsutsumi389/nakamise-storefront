"use client";

import Link from "next/link";
import { useActionState } from "react";
import { changeAddress } from "@/app/actions";

/** 住所帳の1件に対する操作。 */
export function AddressActions({ id, isDefault, label }: { id: string; isDefault: boolean; label: string }) {
  const [state, action, pending] = useActionState(changeAddress, {});
  return (
    <form action={action} className="item-actions" aria-busy={pending}>
      <input type="hidden" name="id" value={id} />
      <Link className="link" href={`/addresses/${id}`} aria-label={`${label}を直す`}>直す</Link>
      {!isDefault && <button className="link" name="do" value="default" disabled={pending} aria-label={`${label}をいつもの届け先にする`}>いつもの届け先にする</button>}
      <button className="link" name="do" value="delete" disabled={pending} aria-label={`${label}を消す`}>消す</button>
      {state.error && <p className="error" role="alert">{state.error}</p>}
    </form>
  );
}

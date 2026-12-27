"use client";

import Link from "next/link";
import { useActionState } from "react";
import { saveAddress } from "@/app/actions";
import type { Address } from "@/lib/checkout";
import { AddressFields } from "./address-fields";

/** 住所帳の1件を加えるか、直す。 */
export function AddressForm({ id, address, firstKey }: { id?: string; address?: Address; firstKey: string }) {
  const [state, action, pending] = useActionState(saveAddress, { key: firstKey });
  return (
    <form action={action} className="panel stack narrow" noValidate>
      {id && <input type="hidden" name="id" value={id} />}
      {state.error && <p className="notice" role="alert">{state.error}</p>}
      <AddressFields value={state.address ?? address} errors={state.errors} />
      {!id && <label className="check"><input type="checkbox" name="makeDefault" defaultChecked={state.makeDefault} />いつもの届け先にする</label>}
      <div className="row">
        <button type="submit" className="button" disabled={pending}>{pending ? "保存しています" : "保存する"}</button>
        <Link href="/addresses" className="button quiet">やめる</Link>
      </div>
    </form>
  );
}

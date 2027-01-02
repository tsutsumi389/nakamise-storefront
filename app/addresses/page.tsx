import type { Metadata } from "next";
import Link from "next/link";
import { AccountNav } from "@/components/account-nav";
import { AddressActions } from "@/components/address-actions";
import { AddressText } from "@/components/address-text";
import { LoginGate } from "@/components/login-gate";
import { listAddresses } from "@/lib/addresses";
import { unlisted } from "@/lib/seo";
import { getMember } from "@/lib/session";

export const metadata: Metadata = { title: "届け先", ...unlisted };

export default async function AddressesPage() {
  if (!(await getMember())) return <LoginGate title="ログインして届け先を見る" next="/addresses" />;
  const addresses = await listAddresses();
  if (addresses.length === 0) {
    return (
      <><AccountNav current="/addresses" />
      <div className="empty">
        <h1>届け先はまだありません</h1>
        <p>登録しておくと、注文のときに選ぶだけで済みます。</p>
        <Link href="/addresses/new" className="button">届け先を加える</Link>
      </div></>
    );
  }
  return (
    <>
      <AccountNav current="/addresses" />
      <div className="head"><h1>届け先</h1><Link href="/addresses/new" className="button">届け先を加える</Link></div>
      <ul className="book">
        {addresses.map((a) => a.content && (
          <li key={a.id} className="panel">
            {a.isDefault && <span className="state">いつもの届け先</span>}
            <AddressText address={a.content} />
            <p className="sub">{a.content.phoneNumber}</p>
            <AddressActions id={a.id} isDefault={a.isDefault} label={`${a.content.recipientName} 様 ${a.content.addressLine1}`} />
          </li>
        ))}
      </ul>
    </>
  );
}

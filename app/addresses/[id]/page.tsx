import type { Metadata } from "next";
import { randomUUID } from "node:crypto";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AddressForm } from "@/components/address-form";
import { LoginGate } from "@/components/login-gate";
import { listAddresses } from "@/lib/addresses";
import { addressOf } from "@/lib/checkout";
import { unlisted } from "@/lib/seo";
import { getMember } from "@/lib/session";

export const metadata: Metadata = { title: "届け先の入力", ...unlisted };

/** id が new なら加え、それ以外なら直す。 */
export default async function AddressPage({ params }: PageProps<"/addresses/[id]">) {
  const { id } = await params;
  if (!(await getMember())) return <LoginGate title="ログインして届け先を見る" next={`/addresses/${id}`} />;
  const content = id === "new" ? undefined : (await listAddresses()).find((a) => a.id === id)?.content;
  if (id !== "new" && !content) notFound();
  return (
    <>
      <nav className="crumbs" aria-label="いまの場所"><Link href="/addresses">届け先</Link></nav>
      <div className="head"><h1>{content ? "届け先を直す" : "届け先を加える"}</h1></div>
      {content ? <AddressForm id={id} address={addressOf(content)} firstKey="" /> : <AddressForm firstKey={randomUUID()} />}
    </>
  );
}

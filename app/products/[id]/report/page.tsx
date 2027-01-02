import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LoginGate } from "@/components/login-gate";
import { ReportForm } from "@/components/report-form";
import { getProduct } from "@/lib/api";
import { unlisted } from "@/lib/seo";
import { getMember } from "@/lib/session";

export const metadata: Metadata = { title: "問題のある商品を知らせる", ...unlisted };

export default async function ReportPage({ params }: PageProps<"/products/[id]/report">) {
  const { id } = await params;
  if (!(await getMember())) return <LoginGate title="ログインして運営に知らせる" next={`/products/${id}/report`} />;
  const product = await getProduct(id);
  if (!product) notFound();
  return (
    <div className="narrow">
      <nav className="crumbs" aria-label="いまの場所"><Link href={`/products/${id}`}>{product.content?.name}</Link></nav>
      <div className="head"><h1>問題のある商品を知らせる</h1></div>
      <ReportForm product={id} />
    </div>
  );
}

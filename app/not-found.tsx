import Link from "next/link";
import { Suspense } from "react";
import { ForYouShelf } from "@/components/suggestions";

export default function NotFound() {
  return (
    <><div className="empty">
      <h1>ページが見つかりません</h1>
      <p>販売が終わったか、URLが間違っています。</p>
      <Link href="/" className="button">すべての商品を見る</Link>
    </div>
    <Suspense><ForYouShelf /></Suspense></>
  );
}

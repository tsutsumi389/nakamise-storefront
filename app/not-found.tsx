import Link from "next/link";

export default function NotFound() {
  return (
    <>
      <h1>ページが見つかりません</h1>
      <p className="empty">販売が終わったか、URLが間違っています。<Link href="/">すべての商品</Link>から探してください。</p>
    </>
  );
}

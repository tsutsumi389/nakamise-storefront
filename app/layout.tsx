import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AccountLinks } from "@/components/account-links";
import { CartLink, CartLinkView } from "@/components/cart-link";
import { Lantern } from "@/components/icons";
import { SearchBox, SearchBoxView } from "@/components/search-box";
import { Ways } from "@/components/ways";
import { titleOf } from "@/lib/seo";
import "@fontsource/line-seed-jp/400.css";
import "@fontsource/line-seed-jp/700.css";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: titleOf(), template: titleOf("%s") },
  description: "いろいろな店の品物をまとめて選べるモール",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ja">
      <body>
        <a className="skip" href="#main">本文へ移動</a>
        <header className="bar">
          <Link href="/" className="logo"><Lantern />仲見世</Link>
          <Suspense fallback={<SearchBoxView q="" />}><SearchBox /></Suspense>
          <nav className="mine" aria-label="買い物">
            <Suspense><AccountLinks /></Suspense>
            <Suspense fallback={<CartLinkView count={0n} />}><CartLink /></Suspense>
          </nav>
        </header>
        <nav className="ways" aria-label="特集とカテゴリ"><Suspense><Ways /></Suspense></nav>
        <main id="main">{children}</main>
        <footer className="footer">
          <Link href="/" className="logo"><Lantern />仲見世</Link>
          <p>価格はすべて税込みです。いまはテスト用の決済で動いていて、実際の支払いと発送はありません。</p>
        </footer>
      </body>
    </html>
  );
}

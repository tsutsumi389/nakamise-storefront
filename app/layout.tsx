import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { Lantern, SearchIcon } from "@/components/icons";
import "@fontsource/line-seed-jp/400.css";
import "@fontsource/line-seed-jp/700.css";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "仲見世", template: "%s | 仲見世" },
  description: "いろいろな店の品物をまとめて選べるモール",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ja">
      <body>
        <a className="skip" href="#main">本文へ移動</a>
        <header className="bar">
          <Link href="/" className="logo"><Lantern />仲見世</Link>
          <Form action="/" role="search" className="search">
            <label htmlFor="q" className="hidden">商品名で探す</label>
            <input id="q" name="q" type="search" maxLength={100} placeholder="商品名で探す" />
            <button type="submit" aria-label="探す"><SearchIcon /></button>
          </Form>
        </header>
        <main id="main">{children}</main>
        <footer className="footer">
          <Link href="/" className="logo"><Lantern />仲見世</Link>
          <p>価格はすべて税込みです。注文の機能は準備中です。</p>
        </footer>
      </body>
    </html>
  );
}

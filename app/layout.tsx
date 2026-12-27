import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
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
        <header className="top">
          <Link href="/" className="logo">仲見世</Link>
          <Form action="/" role="search">
            <label htmlFor="q" className="hidden">商品名で探す</label>
            <input id="q" name="q" type="search" maxLength={100} placeholder="商品名で探す" />
            <button type="submit">探す</button>
          </Form>
        </header>
        <main id="main">{children}</main>
        <footer>価格はすべて税込みです。注文の機能は準備中です。</footer>
      </body>
    </html>
  );
}

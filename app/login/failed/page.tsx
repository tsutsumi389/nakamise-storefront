import type { Metadata } from "next";
import { unlisted } from "@/lib/seo";

export const metadata: Metadata = { title: "ログインできませんでした", ...unlisted };

export default function LoginFailedPage() {
  return (
    <div className="empty">
      <h1>ログインできませんでした</h1>
      <p>時間がたちすぎたか、途中で取りやめています。もう一度お試しください。</p>
      <a className="button" href="/login">ログイン</a>
    </div>
  );
}

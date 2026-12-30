import { type NextRequest, NextResponse } from "next/server";
import { securityHeaders } from "@/lib/security-headers";

// 画面ごとに使い捨ての値を作り、その値を付けたスクリプトだけを動かす。
// Next.js は、要求の Content-Security-Policy から値を読み、自分のスクリプトに付ける。
export function proxy(request: NextRequest) {
  const nonce = btoa(crypto.randomUUID());
  const headers = securityHeaders({
    nonce,
    https: process.env.PUBLIC_URL?.startsWith("https://") ?? false,
    development: process.env.NODE_ENV === "development",
  });
  const forwarded = new Headers(request.headers);
  forwarded.set("Content-Security-Policy", headers["Content-Security-Policy"]);
  const response = NextResponse.next({ request: { headers: forwarded } });
  for (const [name, value] of Object.entries(headers)) response.headers.set(name, value);
  return response;
}

export const config = {
  // 中身の変わらないファイルと、動いているかの確認には要らない。
  matcher: ["/((?!_next/static|healthz|icon.svg).*)"],
};

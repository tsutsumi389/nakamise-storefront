/** すべての画面に付けるヘッダー。 */
export function securityHeaders({ nonce, https, development }: { nonce: string; https: boolean; development: boolean }) {
  const policy = [
    "default-src 'self'",
    // 開発中の Next.js は、eval を使う。
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${development ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    // 商品の画像は、店舗が登録した https のURL。
    "img-src 'self' data: https:",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ];
  return {
    "Content-Security-Policy": policy.join("; "),
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Cross-Origin-Opener-Policy": "same-origin",
    "Permissions-Policy": "camera=(), geolocation=(), microphone=()",
    ...(https && { "Strict-Transport-Security": "max-age=31536000" }),
  };
}

import "server-only";

export function env(name: "API_URL" | "IDENTITY_URL" | "CLIENT_SECRET" | "PUBLIC_URL"): string {
  const v = process.env[name];
  if (!v) throw new Error(`環境変数 ${name} が設定されていません`);
  return v;
}

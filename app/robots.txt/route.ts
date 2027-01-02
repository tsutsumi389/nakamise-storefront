import { env } from "@/lib/env";
import { robots } from "@/lib/sitemap";

export const dynamic = "force-dynamic"; // PUBLIC_URL は、動かすときに決まる
export const GET = () => new Response(robots(env("PUBLIC_URL")), { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" } });

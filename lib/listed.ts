import "server-only";
import share from "@/app/share.png";
import { env } from "./env";
import { listed } from "./seo";

/** 検索エンジンに出す画面の情報。写真がなければ、モールの絵を共有に使う。 */
export const listedPage = (page: { path: string; title?: string; description?: string; images?: string[] }) =>
  listed({ ...page, site: env("PUBLIC_URL"), shareImage: share.src });

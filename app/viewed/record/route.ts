import { type NextRequest, NextResponse } from "next/server";
import { readCookie, setCookie } from "@/lib/session";
import { addViewed, isProductId, readViewed } from "@/lib/viewed-list";

/** 見た商品を覚える。画面が開いた後に、components/record-view.tsx が送る。 */
export async function POST(request: NextRequest) {
  // ほかのサイトから、見ていない商品を加えられないようにする。
  if (request.headers.get("Sec-Fetch-Site") !== "same-origin") return new NextResponse(null, { status: 403 });
  const id = await request.text();
  if (!isProductId(id)) return new NextResponse(null, { status: 400 });
  await setCookie("viewed", addViewed(readViewed(await readCookie("viewed")), id));
  return new NextResponse(null, { status: 204 });
}

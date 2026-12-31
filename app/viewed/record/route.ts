import { type NextRequest, NextResponse } from "next/server";
import { joinExperiments, recordOpened } from "@/lib/experiments";
import { readCookie, setCookie } from "@/lib/session";
import { addViewed, isProductId } from "@/lib/viewed-list";

/** 見た商品を覚える。画面が開いた後に、components/record-view.tsx が送る。 */
export async function POST(request: NextRequest) {
  // ほかのサイトから、見ていない商品を加えられないようにする。
  if (request.headers.get("Sec-Fetch-Site") !== "same-origin") return new NextResponse(null, { status: 403 });
  const id = await request.text();
  if (!isProductId(id)) return new NextResponse(null, { status: 400 });
  await recordOpened(id).catch((e: unknown) => console.error(e));
  await setCookie("viewed", addViewed(await readCookie("viewed"), id));
  await joinExperiments();
  return new NextResponse(null, { status: 204 });
}

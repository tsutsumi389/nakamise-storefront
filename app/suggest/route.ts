import { type NextRequest, NextResponse } from "next/server";
import { suggest } from "@/lib/api";
import { choicesOf } from "@/lib/suggest-list";

/** 検索欄に入力している途中の候補。入力した文字は、どこにも残さない。 */
export async function GET(request: NextRequest) {
  // ほかのサイトの画面から、入力のたびの問い合わせに使われないようにする。
  if (request.headers.get("Sec-Fetch-Site") !== "same-origin") return new NextResponse(null, { status: 403 });
  const q = request.nextUrl.searchParams.get("q")?.trim().slice(0, 100);
  return NextResponse.json(q ? choicesOf(await suggest(q)) : [], { headers: { "Cache-Control": "private, max-age=60" } });
}

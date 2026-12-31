import { type NextRequest, NextResponse } from "next/server";
import { recordImagesSeen } from "@/lib/experiments";

/** 写真のテストをしている商品を、一覧で見たことを残す。components/record-image.tsx が、テストのIDを . でつないで送る。 */
export async function POST(request: NextRequest) {
  if (request.headers.get("Sec-Fetch-Site") !== "same-origin") return new NextResponse(null, { status: 403 });
  await recordImagesSeen((await request.text()).split(".")).catch((e: unknown) => console.error(e));
  return new NextResponse(null, { status: 204 });
}

import { type NextRequest, NextResponse } from "next/server";
import { api } from "@/lib/api";

/** 探された言葉を数える。画面が開いた後に、components/record-search.tsx が送る。 */
export async function POST(request: NextRequest) {
  if (request.headers.get("Sec-Fetch-Site") !== "same-origin") return new NextResponse(null, { status: 403 });
  const query = (await request.text()).slice(0, 100);
  await api().search.recordSearch({ query }).catch((e: unknown) => console.error(e));
  return new NextResponse(null, { status: 204 });
}

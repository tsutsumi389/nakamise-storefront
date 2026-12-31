import { type NextRequest, NextResponse } from "next/server";
import { recordSeen } from "@/lib/experiments";

/** 実験の画面を見たことを残す。画面が開いた後に、components/record-experiment.tsx が送る。 */
export async function POST(request: NextRequest) {
  if (request.headers.get("Sec-Fetch-Site") !== "same-origin") return new NextResponse(null, { status: 403 });
  await recordSeen(await request.text()).catch((e: unknown) => console.error(e));
  return new NextResponse(null, { status: 204 });
}

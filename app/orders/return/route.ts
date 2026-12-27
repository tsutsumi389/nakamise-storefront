import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { resumeOrder } from "@/lib/orders";

/**
 * 本人認証の画面から戻る場所。order が付けた注文のIDを見て、注文の画面へ移す。
 * 移る前に支払いを進め、次の画面のカートの点数が古くならないようにする。
 */
export async function GET(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("order") ?? "";
  if (!/^[0-9a-f-]{36}$/.test(id)) redirect("/orders");
  await resumeOrder(id).catch((e: unknown) => console.error(e)); // 失敗しても、注文の画面でやり直す
  redirect(`/orders/${id}`);
}

import "server-only";
import type { MessageInitShape } from "@bufbuild/protobuf";
import { Code, ConnectError } from "@connectrpc/connect";
import {
  type PostReviewRequestSchema, type ReportProductRequestSchema, type StartThreadRequestSchema, SupportService,
} from "@nakamise/contracts/support/v1/support_service";
import { cache } from "react";
import { callerOf, member, mustMember } from "./caller";

const as = callerOf(SupportService);

export async function listThreads(pageToken?: string) {
  return as(await mustMember(), (c, o) => c.listThreads({ pageToken }, o));
}

/** 見つからないか、本人のものでなければ undefined。 */
export const getThread = cache(async (threadId: string) => {
  const who = await mustMember();
  try {
    return await as(who, (c, o) => c.getThread({ threadId }, o));
  } catch (e) {
    if ([Code.NotFound, Code.InvalidArgument].includes(ConnectError.from(e).code)) return undefined;
    throw e;
  }
});

/** 読んでいない連絡があるか。ログインしていないか、確かめられなければ false。 */
export const hasUnread = cache(async () => {
  try {
    const who = await member();
    return !!who && (await as(who, (c, o) => c.listThreads({ unreadOnly: true, pageSize: 1 }, o), 2_000)).threads.length > 0;
  } catch (e) {
    console.error(e);
    return false;
  }
});

export async function markRead(threadId: string) {
  await as(await mustMember(), (c, o) => c.markThreadRead({ threadId }, o));
}

export async function startThread(req: MessageInitShape<typeof StartThreadRequestSchema>) {
  return (await as(await mustMember(), (c, o) => c.startThread(req, o))).thread;
}

export async function sendMessage(threadId: string, body: string, idempotencyKey: string) {
  await as(await mustMember(), (c, o) => c.sendMessage({ threadId, body, idempotencyKey }, o));
}

export async function escalateThread(threadId: string, body: string) {
  await as(await mustMember(), (c, o) => c.escalateThread({ threadId, body }, o));
}

export async function reportProduct(req: MessageInitShape<typeof ReportProductRequestSchema>) {
  await as(await mustMember(), (c, o) => c.reportProduct(req, o));
}

export async function postReview(req: MessageInitShape<typeof PostReviewRequestSchema>) {
  await as(await mustMember(), (c, o) => c.postReview(req, o));
}

/** 書いたレビュー。鍵は「店舗別注文のID/商品のID」。読めなくても、注文の画面は見せる。 */
export async function listMyReviews(sellerOrderIds: string[]) {
  const res = await as(await mustMember(), (c, o) => c.listMyReviews({ sellerOrderIds }, o)).catch((e: unknown) => { console.error(e); return undefined; });
  return res && new Map(res.reviews.flatMap((r) => (r.review ? [[`${r.sellerOrderId}/${r.review.productId}`, r.review] as const] : [])));
}

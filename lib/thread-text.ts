import { Party, type Thread, ThreadStatus } from "@nakamise/contracts/support/v1/support_service";

export const threadStatusLabel: Record<number, string> = {
  [ThreadStatus.ESCALATED]: "運営に相談中",
  [ThreadStatus.RESOLVED]: "運営の対応が済みました",
};

export const senderLabel = (sender: Party, shopName: string) =>
  ({ [Party.BUYER]: "あなた", [Party.SHOP]: shopName, [Party.STAFF]: "仲見世の運営" } as Record<number, string>)[sender] ?? "";

/** 何についてのやり取りか。 */
export const topicLabel = (t: Thread) => t.productName || (t.orderNumber && `注文番号 ${t.orderNumber}`);

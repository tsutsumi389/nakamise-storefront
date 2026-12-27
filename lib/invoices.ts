import "server-only";
import { Code, ConnectError } from "@connectrpc/connect";
import { AccountingService } from "@nakamise/contracts/accounting/v1/accounting_service";
import { callerOf, mustMember } from "./caller";

const as = callerOf(AccountingService);

/** 発送の前か、本人の注文でなければ undefined。 */
export async function getInvoice(sellerOrderId: string) {
  const who = await mustMember();
  try {
    return (await as(who, (c, o) => c.getInvoice({ sellerOrderId }, o))).invoice;
  } catch (e) {
    const { code } = ConnectError.from(e);
    if (code === Code.NotFound || code === Code.InvalidArgument) return undefined;
    throw e;
  }
}

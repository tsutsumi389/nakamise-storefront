import "server-only";
import { PromotionService } from "@nakamise/contracts/promotion/v1/promotion_service";
import { callerOf, mustMember } from "./caller";

const as = callerOf(PromotionService);

export async function getPoints() {
  return as(await mustMember(), (c, o) => c.getPoints({}, o));
}

export async function listPointEntries(pageToken?: string) {
  return as(await mustMember(), (c, o) => c.listPointEntries({ pageToken }, o));
}

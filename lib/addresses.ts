import "server-only";
import { CustomerService } from "@nakamise/contracts/customer/v1/customer_service";
import { cache } from "react";
import { callerOf, mustMember } from "./caller";
import type { Address } from "./checkout";

const as = callerOf(CustomerService);

/** いつもの届け先が先頭。 */
export const listAddresses = cache(async () => (await as(await mustMember(), (c, o) => c.listAddresses({}, o))).addresses);

export async function createAddress(content: Address, makeDefault: boolean, idempotencyKey: string) {
  await as(await mustMember(), (c, o) => c.createAddress({ content, makeDefault, idempotencyKey }, o));
}

export async function updateAddress(addressId: string, content: Address) {
  await as(await mustMember(), (c, o) => c.updateAddress({ addressId, content }, o));
}

export async function deleteAddress(addressId: string) {
  await as(await mustMember(), (c, o) => c.deleteAddress({ addressId }, o));
}

export async function setDefaultAddress(addressId: string) {
  await as(await mustMember(), (c, o) => c.setDefaultAddress({ addressId }, o));
}

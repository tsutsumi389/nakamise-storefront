import type { Address } from "@/lib/checkout";

/** 届け先を、宛名の形で書く。 */
export function AddressText({ address: a }: { address: Address }) {
  return (
    <p className="text">
      {`〒${a.postalCode.slice(0, 3)}-${a.postalCode.slice(3)}\n${a.prefecture}${a.addressLine1}${a.addressLine2 && `\n${a.addressLine2}`}\n${a.recipientName} 様`}
    </p>
  );
}

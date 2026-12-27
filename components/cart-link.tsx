import Link from "next/link";
import { getCart } from "@/lib/orders";
import { readVisitor } from "@/lib/visitor";
import { CartIcon } from "./icons";

/** 上の帯のカート。点数を数えられなくても、画面全体は止めない。 */
export async function CartLink() {
  if (!(await readVisitor())) return <CartLinkView count={0n} />;
  const cart = await getCart().catch((e: unknown) => { console.error(e); return undefined; });
  const n = cart?.shops.flatMap((s) => s.lines).reduce((sum, l) => sum + l.quantity, 0n) ?? 0n;
  return <CartLinkView count={n} />;
}

export function CartLinkView({ count }: { count: bigint }) {
  return (
    <Link href="/cart" className="cart-link" aria-label={count > 0n ? `カート（${count}点）` : "カート"}>
      <CartIcon />
      {count > 0n && <span className="count">{count > 99n ? "99+" : String(count)}</span>}
    </Link>
  );
}

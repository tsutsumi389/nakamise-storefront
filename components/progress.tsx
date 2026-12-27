import type { SellerOrder } from "@nakamise/contracts/order/v1/order_service";
import { progressOf } from "@/lib/order-text";

/** 注文から届くまでの、どこまで進んだか。取り消した注文では出さない。 */
export function Progress({ order }: { order: SellerOrder }) {
  const steps = progressOf(order);
  if (steps.length === 0) return null;
  return (
    <ol className="progress" aria-label="届くまでの進み具合">
      {steps.map((s) => (
        <li key={s.text} data-done={s.done || undefined} aria-current={s.now ? "step" : undefined}>{s.text}</li>
      ))}
    </ol>
  );
}

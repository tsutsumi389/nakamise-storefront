import type { CartLine, OrderLine } from "@nakamise/contracts/order/v1/order_service";
import { yen } from "@/lib/format";
import { answersLabel, partsOf } from "@/lib/options";

/** 選んだことと、追加の料金。何も選んでいなければ出さない。 */
export function Customizations({ line: l }: { line: Pick<CartLine | OrderLine, "quantity" | "customizations" | "optionsYen"> }) {
  if (l.customizations.length === 0) return null;
  const parts = partsOf(l);
  return (
    <span className="block">
      {parts.map((p) => <span key={JSON.stringify(p.answers)} className="answers block">{answersLabel(p.answers)}{parts.length > 1 && `（${p.quantity}点）`}</span>)}
      {l.optionsYen > 0n && <span className="sub block">追加の料金 {yen(l.optionsYen)}</span>}
    </span>
  );
}

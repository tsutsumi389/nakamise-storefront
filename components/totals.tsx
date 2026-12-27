import type { CartShop } from "@nakamise/contracts/order/v1/order_service";
import { yen } from "@/lib/format";

/** 店舗ごとの小計と送料、合計。 */
export function Totals({ shops, total }: { shops: Pick<CartShop, "shopId" | "shopName" | "itemsTotalYen" | "shippingFeeYen">[]; total: bigint }) {
  return (
    <dl className="totals">
      {shops.map((s) => (
        <div key={s.shopId}>
          <dt>{s.shopName}</dt>
          <dd>{yen(s.itemsTotalYen)}</dd>
          <dt className="sub">送料</dt>
          <dd className="sub">{s.shippingFeeYen > 0n ? yen(s.shippingFeeYen) : "無料"}</dd>
        </div>
      ))}
      <div className="sum">
        <dt>合計（税込み）</dt>
        <dd className="price">{yen(total)}</dd>
      </div>
    </dl>
  );
}

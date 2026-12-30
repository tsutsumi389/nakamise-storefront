import type { CartShop } from "@nakamise/contracts/order/v1/order_service";
import { points, yen } from "@/lib/format";

type Props = {
  shops: (Pick<CartShop, "shopId" | "shopName" | "itemsTotalYen" | "shippingFeeYen" | "discountYen"> & Partial<Pick<CartShop, "shippingFeeVaries">>)[];
  mallDiscount: bigint;
  used: bigint;
  couponName: string;
  total: bigint;
};

/** 店舗ごとの小計と送料、値引き、合計。used は使うポイント。 */
export function Totals({ shops, mallDiscount, used, couponName, total }: Props) {
  const off = mallDiscount > 0n || used > 0n || shops.some((s) => s.discountYen > 0n);
  return (
    <dl className="totals">
      {shops.map((s) => (
        <div key={s.shopId}>
          <dt>{s.shopName}</dt>
          <dd>{yen(s.itemsTotalYen)}</dd>
          <dt className="sub">送料{s.shippingFeeVaries && "（届け先で変わります）"}</dt>
          <dd className="sub">{s.shippingFeeYen > 0n ? yen(s.shippingFeeYen) : "無料"}</dd>
          {s.discountYen > 0n && <><dt className="off">{couponName}</dt><dd className="off">-{yen(s.discountYen)}</dd></>}
        </div>
      ))}
      {(mallDiscount > 0n || used > 0n) && (
        <div>
          {mallDiscount > 0n && <><dt className="off">{couponName}</dt><dd className="off">-{yen(mallDiscount)}</dd></>}
          {used > 0n && <><dt className="off">使うポイント</dt><dd className="off">-{points(used)}</dd></>}
        </div>
      )}
      <div className="sum">
        <dt>{off ? "カードで支払う額" : "合計"}（税込み）</dt>
        <dd className="price">{yen(total)}</dd>
      </div>
    </dl>
  );
}

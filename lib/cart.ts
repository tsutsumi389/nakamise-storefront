// カートの、Next.js に依存しない処理。

/** 1つの商品をカートに入れられる数。order の決まりと同じにする。 */
export const maxQuantity = 99n;

/**
 * カートに inCart 点ある商品に、さらに more 点を加えた後の数。加えられないときは、その理由。
 * available は在庫。分からなければ undefined にし、注文するときの確認に任せる。
 */
export function addedQuantity(inCart: bigint, more: bigint, available: bigint | undefined): { quantity: bigint } | { error: string } {
  const quantity = inCart + more;
  const short = available !== undefined && available < maxQuantity;
  const limit = short ? available : maxQuantity;
  if (quantity <= limit) return { quantity };
  if (limit <= 0n) return { error: "売り切れました。" };
  const why = short ? `在庫は残り${limit}点です。` : `1つの商品をカートに入れられるのは${limit}点までです。`;
  if (inCart === 0n) return { error: `${why}数量を減らしてください。` };
  return { error: `${why}カートにはもう${inCart}点入っている${inCart < limit ? `ので、入れられるのはあと${limit - inCart}点です。` : "ため、これ以上は入れられません。"}` };
}

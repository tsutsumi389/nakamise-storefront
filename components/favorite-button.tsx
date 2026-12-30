"use client";

import { useActionState } from "react";
import { changeFavorite, changeFavoriteNotice } from "@/app/actions";
import { HeartIcon } from "./icons";

/** 商品の画面の、お気に入りに入れるボタン。ログインしていなければ、ログインへ進む。 */
export function FavoriteButton({ product, on, member }: { product: string; on: boolean; member: boolean }) {
  const [state, action, pending] = useActionState(changeFavorite, {});
  // /login は先読みさせないため、Link を使わない。
  if (!member) return <a className="button quiet favorite" href={`/login?next=${encodeURIComponent(`/products/${product}`)}`}><HeartIcon />お気に入りに入れる</a>;
  return (
    <form action={action}>
      <input type="hidden" name="product" value={product} />
      <button className="button quiet favorite" name="do" value={on ? "remove" : "add"} disabled={pending} data-on={on || undefined}>
        <HeartIcon />{on ? "お気に入りから外す" : "お気に入りに入れる"}
      </button>
      {state.error && <p className="error" role="alert">{state.error}</p>}
    </form>
  );
}

/** お気に入りの一覧から外す。 */
export function RemoveFavorite({ product, name }: { product: string; name: string }) {
  const [state, action, pending] = useActionState(changeFavorite, {});
  return (
    <form action={action}>
      <input type="hidden" name="product" value={product} />
      <button className="link" name="do" value="remove" disabled={pending} aria-label={`${name}をお気に入りから外す`}>外す</button>
      {state.error && <p className="error" role="alert">{state.error}</p>}
    </form>
  );
}

/** 入荷と値下げのメールを受け取るかどうか。 */
export function FavoriteNotice({ on }: { on: boolean }) {
  const [state, action, pending] = useActionState(changeFavoriteNotice, {});
  return (
    <form action={action} className="notify">
      <p>{on ? "入荷したときと、値下げされたときに、メールで知らせます。" : "入荷と値下げの知らせは止めています。"}</p>
      <button className="link" name="notice" value={on ? "" : "on"} disabled={pending}>{on ? "知らせを止める" : "知らせを受け取る"}</button>
      {state.error && <p className="error" role="alert">{state.error}</p>}
    </form>
  );
}

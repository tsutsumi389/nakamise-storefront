import type { Review } from "@nakamise/contracts/support/v1/support_service";
import Link from "next/link";
import { dayLabel } from "@/lib/order-text";
import { Stars } from "./stars";

/** 商品のレビュー。新しい順。 */
export function Reviews({ productId, reviews, next, paged }: { productId: string; reviews: Review[]; next: string; paged: boolean }) {
  return (
    <section id="reviews">
      <div className="head"><h2>買った人のレビュー</h2></div>
      {reviews.length === 0 && <p className="sub">レビューはまだありません。商品が届いた後に、注文の内容から書けます。</p>}
      <ul className="reviews">
        {reviews.map((r) => (
          <li key={r.id}>
            <p><Stars ratingX10={r.rating * 10} /><span className="sub">{dayLabel(r.postedAt?.seconds)}</span></p>
            {r.body && <p className="text">{r.body}</p>}
            {r.reply && <div className="reply"><strong>店舗からの返事</strong><p className="text">{r.reply}</p></div>}
          </li>
        ))}
      </ul>
      {(next || paged) && (
        <nav className="pages" aria-label="レビューのページ">
          {paged && <Link className="button quiet" href={`/products/${productId}#reviews`}>最初のレビュー</Link>}
          {next && <Link className="button" href={`/products/${productId}?reviews=${next}#reviews`}>次のレビュー</Link>}
        </nav>
      )}
    </section>
  );
}

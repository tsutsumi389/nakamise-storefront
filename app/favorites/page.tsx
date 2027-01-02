import type { Metadata } from "next";
import Link from "next/link";
import { AccountNav } from "@/components/account-nav";
import { FavoriteNotice, RemoveFavorite } from "@/components/favorite-button";
import { LoginGate } from "@/components/login-gate";
import { ProductImage } from "@/components/product-image";
import { listFavorites } from "@/lib/favorites";
import { yen } from "@/lib/format";
import { unlisted } from "@/lib/seo";
import { getMember } from "@/lib/session";

export const metadata: Metadata = { title: "お気に入り", ...unlisted };

export default async function FavoritesPage() {
  if (!(await getMember())) return <LoginGate title="ログインしてお気に入りを見る" next="/favorites" />;
  const { favorites, notice } = await listFavorites();
  if (favorites.length === 0) {
    return (
      <><AccountNav current="/favorites" />
      <div className="empty">
        <h1>お気に入りはまだありません</h1>
        <p>商品の写真にあるハートを押しておくと、入荷や値下げをメールで知らせます。</p>
        <Link href="/" className="button">商品を探す</Link>
      </div></>
    );
  }
  return (
    <>
      <AccountNav current="/favorites" />
      <div className="head"><h1>お気に入り</h1></div>
      <FavoriteNotice on={notice} />
      <ul className="grid">
        {favorites.map((f, i) => {
          const body = (
            <>
              <span className="frame"><ProductImage src={f.imageUrl || undefined} alt={f.name} eager={i < 4} /></span>
              <span className="shop">{f.shopName}</span>
              <span className="name">{f.name}</span>
              {f.available
                ? <span className="price">{yen(f.minPriceYen)}{f.minPriceYen !== f.maxPriceYen && "から"}{!f.inStock && <small>売り切れ</small>}</span>
                : <span className="sub">いまは販売していません</span>}
            </>
          );
          return (
            <li key={f.productId}>
              {f.available ? <Link href={`/products/${f.productId}`}>{body}</Link> : <div className="gone">{body}</div>}
              <RemoveFavorite product={f.productId} name={f.name} />
            </li>
          );
        })}
      </ul>
    </>
  );
}

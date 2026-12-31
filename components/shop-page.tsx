import type { ProductHit } from "@nakamise/contracts/search/v1/search_service";
import type { PublicShop } from "@nakamise/contracts/seller/v1/seller_service";
import { dateOnlyLabel, shippingLabel } from "@/lib/format";
import type { Look, shownSections } from "@/lib/shop-design";
import { TruckIcon } from "./icons";
import { ProductGrid } from "./product-grid";
import { ProductImage } from "./product-image";

/** 店舗のロゴ。店舗名の隣に置くので、読み上げない。 */
export const ShopLogo = ({ src }: { src: string | undefined }) =>
  src ? <img className="shop-logo" src={src} alt="" width={96} height={96} /> : null;

/** 店舗のページの先頭。形、色、書体は店舗が選ぶ。photos は、メインの画像がないときに使う商品の写真。 */
export function ShopCover({ shop, look, photos }: { shop: PublicShop; look: Look; photos: string[] }) {
  const { profile, design, shippingRule } = shop;
  const image = look.layout === "center" ? undefined : design?.coverImageUrl || undefined;
  return (
    <div className="cover shop-cover" data-layout={look.layout} data-photo={image ? true : undefined}>
      {image && <img className="cover-photo" src={image} alt="" />}
      <div className="cover-text">
        <ShopLogo src={design?.logoUrl} />
        <h1>{profile?.name}</h1>
        {design?.tagline && <p className="tagline">{design.tagline}</p>}
        <p className="text">{profile?.description}</p>
        {shippingRule && <p className="delivery"><TruckIcon /><span>{shippingLabel(shippingRule)}{shop.shipBy && <><br />いま注文すると、<b>{dateOnlyLabel(shop.shipBy)}までに発送</b></>}</span></p>}
      </div>
      {!image && look.layout === "side" && photos.length === 3 && (
        <div className="trio" aria-hidden="true">
          {photos.map((src) => <ProductImage key={src} src={src} alt="" eager />)}
        </div>
      )}
    </div>
  );
}

/** 店舗が作った読み物とおすすめ。画像のある段は、左右を交互に入れ替える。 */
export function ShopStories({ sections }: { sections: ReturnType<typeof shownSections<ProductHit>> }) {
  return sections.map((s, i) => (
    <section key={i} className="story">
      {(s.heading || s.text || s.imageUrl) && (
        <div className="story-body" data-photo={s.imageUrl ? true : undefined}>
          {s.imageUrl && <img src={s.imageUrl} alt="" loading="lazy" />}
          {(s.heading || s.text) && <div>
            {s.heading && <h2>{s.heading}</h2>}
            {s.text && <p className="text">{s.text}</p>}
          </div>}
        </div>
      )}
      {s.products.length > 0 && <ProductGrid products={s.products} showShop={false} />}
    </section>
  ));
}

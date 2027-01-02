import { ProductImage } from "./product-image";

/** トップの絵。押すと、すべての商品まで進む。いま並んでいる商品の画像を壁のように並べる。画像は飾りなので読み上げない。 */
export function Hero({ images }: { images: string[] }) {
  const tiles = images.length > 0 ? Array.from({ length: 9 }, (_, i) => images[i % images.length]) : [];
  return (
    <a href="#products" className="hero">
      <div>
        <h1>いろいろな店の品物を、まとめて選べる</h1>
        <p>気になる店の商品を、ひとつの場所で見比べられます。</p>
        <span className="onward">商品を見る</span>
      </div>
      {tiles.length > 0 && (
        <div className="wall" aria-hidden="true">
          {[0, 1, 2].map((column) => (
            <div key={column}>
              {tiles.filter((_, i) => i % 3 === column).map((src, i) => <ProductImage key={i} src={src} alt="" eager />)}
            </div>
          ))}
        </div>
      )}
    </a>
  );
}

type Props = { src: string | undefined; alt: string; eager?: boolean };

/** 画像のない商品では、名前の1文字目を出す。 */
export function ProductImage({ src, alt, eager }: Props) {
  if (!src) {
    return (
      <span className="image blank" role="img" aria-label={`${alt}（画像なし）`}>
        {[...alt][0]}
      </span>
    );
  }
  return <img className="image" src={src} alt={alt} width={800} height={800} loading={eager ? "eager" : "lazy"} />;
}

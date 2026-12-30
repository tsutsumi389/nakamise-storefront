import type { ProductHit } from "@nakamise/contracts/search/v1/search_service";
import Link from "next/link";
import { useId } from "react";
import { ProductGrid } from "./product-grid";

/** 商品を横1列に並べる棚。はみ出した分は横に送って見る。商品がなければ何も出さない。 */
export function Shelf({ title, products, more }: { title: string; products: ProductHit[]; more?: { href: string; text: string } }) {
  const id = useId();
  if (products.length === 0) return null;
  return (
    <section className="shelf" aria-labelledby={id}>
      <div className="head"><h2 id={id}>{title}</h2>{more && <Link href={more.href}>{more.text}</Link>}</div>
      <ProductGrid products={products} />
    </section>
  );
}

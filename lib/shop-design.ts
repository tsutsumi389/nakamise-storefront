import { CoverLayout, HeadingFont, ProductLayout, type ShopDesign, type ShopSection } from "@nakamise/contracts/seller/v1/seller_service";

/** 店舗の色に重ねる文字の色。白と黒のうち、差の大きいほう。どの色でも、読みやすさの基準（4.5対1）を満たす。 */
export function onColor(color: string): "#fff" | "#000" {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((i) => {
    const v = Number.parseInt(color.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  const light = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return 1.05 / (light + 0.05) >= (light + 0.05) / 0.05 ? "#fff" : "#000";
}

export type Look = {
  layout: "side" | "wide" | "center";
  font: "gothic" | "mincho";
  large: boolean;
  /** 店舗の色を決める CSS の変数。決めていなければ空。 */
  colors: Record<string, string>;
};

/** 店舗が選んだ見た目を、画面の値にする。知らない値は、最初の見た目にする。 */
export function lookOf(d: ShopDesign | undefined): Look {
  const color = d && /^#[0-9a-f]{6}$/i.test(d.color) ? d.color : undefined;
  return {
    layout: d?.coverLayout === CoverLayout.WIDE ? "wide" : d?.coverLayout === CoverLayout.CENTER ? "center" : "side",
    font: d?.headingFont === HeadingFont.MINCHO ? "mincho" : "gothic",
    large: d?.productLayout === ProductLayout.LARGE,
    colors: color ? { "--shop": color, "--on-shop": onColor(color) } : {},
  };
}

/** 段に入れた商品を、渡した商品（この店舗の、いま販売しているもの）に置き換える。見せるものがなくなった段は除く。 */
export function shownSections<T extends { productId: string }>(sections: ShopSection[], products: T[]) {
  const known = new Map(products.map((p) => [p.productId, p]));
  return sections
    .map((s) => ({ heading: s.heading, text: s.text, imageUrl: s.imageUrl, products: s.productIds.flatMap((id) => known.get(id) ?? []) }))
    .filter((s) => s.text || s.imageUrl || s.products.length > 0);
}

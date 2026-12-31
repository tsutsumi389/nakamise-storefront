import assert from "node:assert/strict";
import { test } from "node:test";
import { create } from "@bufbuild/protobuf";
import { CoverLayout, HeadingFont, ShopDesignSchema } from "@nakamise/contracts/seller/v1/seller_service";
import { lookOf, onColor, shownSections } from "./shop-design.ts";

test("店舗の色に重ねる文字の色", () => {
  assert.deepEqual(["#000000", "#2f4b6e", "#d92f1a", "#f2c94c", "#ffffff"].map(onColor), ["#fff", "#fff", "#fff", "#000", "#000"]);
});

test("見た目の選択", () => {
  assert.deepEqual(lookOf(undefined), { layout: "side", font: "gothic", large: false, colors: {} });
  const d = create(ShopDesignSchema, { color: "#2f4b6e", coverLayout: CoverLayout.WIDE, headingFont: HeadingFont.MINCHO });
  assert.deepEqual(lookOf(d), { layout: "wide", font: "mincho", large: false, colors: { "--shop": "#2f4b6e", "--on-shop": "#fff" } });
  assert.deepEqual(lookOf(create(ShopDesignSchema, { color: "red;background:url(x)", coverLayout: 99 as CoverLayout })).colors, {});
});

test("販売していない商品と、空になった段は出さない", () => {
  const { sections } = create(ShopDesignSchema, { sections: [
    { heading: "おすすめ", productIds: ["b", "x", "a"] }, { heading: "売り終えた", productIds: ["x"] }, { text: "窯の話", productIds: ["x"] },
  ] });
  const shown = shownSections(sections, [{ productId: "a" }, { productId: "b" }]);
  assert.deepEqual(shown.map((s) => [s.heading, s.products.map((p) => p.productId)]), [["おすすめ", ["b", "a"]], ["", []]]);
});

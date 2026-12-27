import coreWebVitals from "eslint-config-next/core-web-vitals";
import typescript from "eslint-config-next/typescript";

const config = [
  ...coreWebVitals,
  ...typescript,
  { ignores: [".next/**", "next-env.d.ts"] },
  {
    rules: {
      // 画像は店舗が登録した任意の https のURL。サーバーから取りに行かないよう、最適化を使わない。
      "@next/next/no-img-element": "off",
    },
  },
];

export default config;

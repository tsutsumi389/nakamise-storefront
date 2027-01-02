import { jsonLdText } from "@/lib/json-ld";

/** 検索エンジンが読む情報。スクリプトとしては動かないので、使い捨ての値（nonce）は要らない。 */
export const JsonLd = ({ data }: { data: Record<string, unknown> | undefined }) =>
  data ? <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdText(data) }} /> : null;

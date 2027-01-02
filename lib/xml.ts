import "server-only";

/** 検索エンジンは何度も読みに来るので、手前で1時間まで覚えてよいことにする。 */
export const xml = (body: string) => new Response(body, { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600" } });

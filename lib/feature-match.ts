import type { FeatureSummary } from "@nakamise/contracts/catalog/v1/feature_service";

/** 全角と半角、大文字と小文字、カタカナとひらがなの違いをなくす。search と同じ揃え方にする。 */
const normalize = (s: string) => s.normalize("NFKC").toLowerCase().replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));

/** 「母の日の贈り物」を「母の日」と「贈り物」に分ける。1文字だけになるところでは分けない。 */
function parts(term: string): string[] {
  const res: string[] = [];
  for (const p of term.split("の").filter(Boolean)) {
    const last = res.at(-1);
    if (last !== undefined && (p.length === 1 || last.length === 1)) res[res.length - 1] = `${last}の${p}`;
    else res.push(p);
  }
  return res;
}

/** 題か紹介の文に、入れた言葉がすべてある特集を、見せる順のまま返す。 */
export function matchFeatures<T extends Pick<FeatureSummary, "title" | "lead">>(features: T[], query: string): T[] {
  const words = normalize(query).split(/\s+/).flatMap(parts);
  if (words.length === 0) return [];
  return features.filter((f) => {
    const text = normalize(`${f.title} ${f.lead}`);
    return words.every((w) => text.includes(w));
  });
}

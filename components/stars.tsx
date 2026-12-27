import { ratingLabel } from "@/lib/format";

/** 評価の星。ratingX10 は、10倍した評価。 */
export function Stars({ ratingX10, count }: { ratingX10: number; count?: bigint }) {
  return (
    <span className="stars">
      <span className="star" style={{ "--rate": `${ratingX10 * 2}%` } as React.CSSProperties} role="img" aria-label={`5点中${ratingLabel(ratingX10)}点`}>★★★★★</span>
      {count !== undefined && <span>{ratingLabel(ratingX10)}（{String(count)}件）</span>}
    </span>
  );
}

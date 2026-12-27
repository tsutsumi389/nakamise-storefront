const names = ["カート", "届け先と支払い", "注文完了"];

/** 買い終わるまでのどこにいるか。now は、いまの段階の番号。 */
export function Steps({ now }: { now: 0 | 1 | 2 }) {
  return (
    <ol className="steps" aria-label="注文の手順">
      {names.map((name, i) => (
        <li key={name} data-done={i < now || undefined} aria-current={i === now ? "step" : undefined}>
          <span aria-hidden="true">{i < now ? "✓" : i + 1}</span>{name}
        </li>
      ))}
    </ol>
  );
}

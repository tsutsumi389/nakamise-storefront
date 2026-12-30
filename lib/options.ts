// のし、包装、名入れなどの選択肢の、Next.js に依存しない処理。
import { OptionKind, type ProductOption } from "@nakamise/contracts/catalog/v1/catalog_service";
import type { CartLine, Customization, OrderLine } from "@nakamise/contracts/order/v1/order_service";
import { yen } from "./format.ts";

export type Answer = { option: string; value: string };
/** 1つの商品のうち、同じ答えの分。何も選んでいなければ answers は空。 */
export type Part = { quantity: bigint; answers: Answer[] };

const keyOf = (answers: Answer[]) => JSON.stringify(answers.map((a) => [a.option, a.value]));
const plain = (c: Pick<Customization, "quantity" | "answers">): Part => ({ quantity: c.quantity, answers: c.answers.map(({ option, value }) => ({ option, value })) });

/** 明細を、答えごとに分ける。 */
export const partsOf = (l: Pick<CartLine | OrderLine, "quantity" | "customizations">): Part[] =>
  l.customizations.length > 0 ? l.customizations.map(plain) : l.quantity > 0n ? [{ quantity: l.quantity, answers: [] }] : [];

/** answers の分の数を、change の結果にする。0 になった分は除く。 */
export function changePart(parts: Part[], answers: Answer[], change: (now: bigint) => bigint): Part[] {
  const key = keyOf(answers);
  const found = parts.some((p) => keyOf(p.answers) === key);
  return (found ? parts : [...parts, { quantity: 0n, answers }]).map((p) => (keyOf(p.answers) === key ? { ...p, quantity: change(p.quantity) } : p)).filter((p) => p.quantity > 0n);
}

export const totalOf = (parts: Part[]) => parts.reduce((n, p) => n + p.quantity, 0n);

/** 2つのカートの同じ商品を、答えごとに多い方の数で合わせる。 */
export const mergeParts = (from: Part[], to: Part[]) => from.reduce((all, p) => changePart(all, p.answers, (now) => (now > p.quantity ? now : p.quantity)), to);

export const optionField = (name: string) => `option-${name}`;

/** 入力した答え。選ばなかったものは除く。 */
export const readAnswers = (form: FormData): Answer[] =>
  [...form].flatMap(([k, v]) => {
    const value = String(v).replaceAll("\r\n", "\n").trim(); // order が保存する形に揃える
    return k.startsWith("option-") && value ? [{ option: k.slice("option-".length), value }] : [];
  });

/** 画面に埋め込んだ答えを読む。 */
export function parseAnswers(json: string): Answer[] {
  try {
    return (JSON.parse(json) as Answer[]).map((a) => ({ option: String(a.option), value: String(a.value) }));
  } catch {
    return [];
  }
}

/** 「のし: お祝い」のような行を並べる。何も選んでいなければ「選択なし」。 */
export const answersLabel = (answers: Answer[]) => answers.map((a) => `${a.option}: ${a.value}`).join("\n") || "選択なし";

const plus = (n: bigint) => (n > 0n ? `＋${yen(n)}` : "");

export type OptionField = { name: string; text: boolean; required: boolean; maxLength: number; hint: string; choices: { value: string; label: string }[] };

/** 商品の画面の入力欄にする。 */
export const optionFields = (options: ProductOption[]): OptionField[] =>
  options.map((o) => {
    const isText = o.kind === OptionKind.TEXT;
    return {
      name: o.name, text: isText, required: o.required, maxLength: o.maxLength,
      hint: [o.required ? "必須" : "任意", isText && plus(o.extraYen), isText && `${o.maxLength}文字まで`, o.note].filter(Boolean).join("・"),
      choices: o.choices.map((c) => ({ value: c.name, label: c.name + (c.extraYen > 0n ? `（${plus(c.extraYen)}）` : "") })),
    };
  });

/** 文字を入れた商品を含むか。お客さまの都合では返品できない。 */
export const isPersonalized = (l: Pick<OrderLine, "customizations">) => l.customizations.some((c) => c.answers.some((a) => a.text));

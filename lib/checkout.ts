import type { CartLine } from "@nakamise/contracts/order/v1/order_service";
import { type Answer, type Part, partsOf, totalOf } from "./options.ts";

/** 都道府県。order が受け付ける名前と同じにする。 */
export const prefectures = (
  "北海道 青森県 岩手県 宮城県 秋田県 山形県 福島県 茨城県 栃木県 群馬県 埼玉県 千葉県 東京都 神奈川県 " +
  "新潟県 富山県 石川県 福井県 山梨県 長野県 岐阜県 静岡県 愛知県 三重県 滋賀県 京都府 大阪府 兵庫県 奈良県 和歌山県 " +
  "鳥取県 島根県 岡山県 広島県 山口県 徳島県 香川県 愛媛県 高知県 福岡県 佐賀県 長崎県 熊本県 大分県 宮崎県 鹿児島県 沖縄県"
).split(" ");

/** テスト用の決済で使えるカード。実際の支払いは発生しない。 */
export const testCards = [
  { token: "test_ok", name: "支払いが通るカード", note: "すぐに注文が確定します" },
  { token: "test_3ds", name: "本人認証が必要なカード", note: "認証の画面を通ってから確定します" },
  { token: "test_declined", name: "断られるカード", note: "注文は成立しません" },
];

export type Address = { recipientName: string; postalCode: string; prefecture: string; addressLine1: string; addressLine2: string; phoneNumber: string };
export type AddressErrors = Partial<Record<keyof Address, string>>;

/** 全角の数字やハイフンで入力しても受け付けられるよう、数字だけにする。 */
export const digits = (s: string) => s.normalize("NFKC").replace(/[^0-9]/g, "");

export function readAddress(form: FormData): Address {
  const text = (k: string) => String(form.get(k) ?? "").trim();
  return {
    recipientName: text("recipientName"), postalCode: digits(text("postalCode")), prefecture: text("prefecture"),
    addressLine1: text("addressLine1"), addressLine2: text("addressLine2"), phoneNumber: digits(text("phoneNumber")),
  };
}

/** API から受け取った住所から、入力欄にある項目だけを取り出す。 */
export const addressOf = (a: Address): Address => ({
  recipientName: a.recipientName, postalCode: a.postalCode, prefecture: a.prefecture,
  addressLine1: a.addressLine1, addressLine2: a.addressLine2, phoneNumber: a.phoneNumber,
});

/** どの欄を直せばよいかを返す。最後の確認は order が行う。 */
export function checkAddress(a: Address): AddressErrors {
  const e: AddressErrors = {};
  if (!a.recipientName || a.recipientName.length > 60) e.recipientName = "お名前を60文字以内で入力してください";
  if (!/^\d{7}$/.test(a.postalCode)) e.postalCode = "郵便番号を7桁の数字で入力してください";
  if (!prefectures.includes(a.prefecture)) e.prefecture = "都道府県を選んでください";
  if (!a.addressLine1 || a.addressLine1.length > 200) e.addressLine1 = "市区町村と番地を入力してください";
  if (a.addressLine2.length > 200) e.addressLine2 = "200文字以内で入力してください";
  if (!/^0\d{9,10}$/.test(a.phoneNumber)) e.phoneNumber = "電話番号を市外局番から入力してください";
  return e;
}

/** 確認した中身を、画面に埋め込む形にする。 */
export const writeLines = (lines: Pick<CartLine, "skuId" | "quantity" | "customizations">[]) =>
  JSON.stringify(lines.map((l) => ({ skuId: l.skuId, parts: partsOf(l) })), (_, v: unknown) => (typeof v === "bigint" ? String(v) : v));

type OrderLineInput = { skuId: string; parts: { quantity: string; answers: Answer[] }[] };

/** 画面に埋め込んだ「お客さまが確認した中身」を読む。形が違えば空にし、order に断らせる。 */
export function readLines(json: FormDataEntryValue | null): { skuId: string; quantity: bigint; customizations: Part[] }[] {
  try {
    const rows = JSON.parse(String(json)) as OrderLineInput[];
    return rows.map((r) => {
      const customizations = r.parts.map((p) => ({ quantity: BigInt(p.quantity), answers: p.answers }));
      // order は、何も選んでいない商品の答えを空で持つ。形が違うと「内容が変わった」とされ、注文できない。
      return { skuId: String(r.skuId), quantity: totalOf(customizations), customizations: customizations.some((p) => p.answers.length > 0) ? customizations : [] };
    });
  } catch {
    return [];
  }
}

import { type Address, type AddressErrors, prefectures } from "@/lib/checkout";

type FieldProps = { name: keyof Address; label: string; hint?: string; autoComplete: string; inputMode?: "numeric" | "tel"; required?: boolean };

const fields: FieldProps[] = [
  { name: "recipientName", label: "お名前", autoComplete: "name", required: true },
  { name: "postalCode", label: "郵便番号", hint: "例: 111-0032", autoComplete: "postal-code", inputMode: "numeric", required: true },
  { name: "prefecture", label: "都道府県", autoComplete: "address-level1", required: true },
  { name: "addressLine1", label: "市区町村と番地", autoComplete: "address-line1", required: true },
  { name: "addressLine2", label: "建物名と部屋番号（なければ空欄）", autoComplete: "address-line2" },
  { name: "phoneNumber", label: "電話番号", hint: "発送の連絡に使います", autoComplete: "tel", inputMode: "tel", required: true },
];

/** 届け先の入力欄。 */
export function AddressFields({ value, errors }: { value?: Address | undefined; errors?: AddressErrors | undefined }) {
  return (
    <div className="fields">
      {fields.map((f) => {
        const error = errors?.[f.name];
        const props = {
          id: f.name, name: f.name, required: f.required, autoComplete: `shipping ${f.autoComplete}`, defaultValue: value?.[f.name] ?? "",
          "data-field": true, "aria-invalid": error ? true : undefined, "aria-describedby": error || f.hint ? `${f.name}-note` : undefined,
        };
        return (
          <div key={f.name} className={`field ${f.name}`}>
            <label htmlFor={f.name}>{f.label}</label>
            {f.name === "prefecture" ? (
              <select key={value?.prefecture} {...props}>
                <option value="">選択する</option>
                {prefectures.map((p) => <option key={p}>{p}</option>)}
              </select>
            ) : (
              <input type="text" inputMode={f.inputMode} maxLength={200} {...props} />
            )}
            {(error || f.hint) && <p id={`${f.name}-note`} className={error ? "error" : "sub"}>{error ?? f.hint}</p>}
          </div>
        );
      })}
    </div>
  );
}

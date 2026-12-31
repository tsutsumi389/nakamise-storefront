type Kept = { value: unknown; at: number };
// Next.js は、画面と Route Handler で同じファイルを別々に読み込むことがある。覚えたものを揃えるため、1か所に置く。
const store = globalThis as typeof globalThis & { nakamiseRemembered?: Map<string, { known?: Kept; loading?: Promise<unknown> }> };
const kept = (store.nakamiseRemembered ??= new Map());

/**
 * どの画面でも同じで、少し古くてもよいものを、すべての画面で待たないよう覚えておく。name は、覚えるものごとに変える。
 * freshMs を過ぎたら、覚えたものを返しながら取り直す。その4倍を過ぎていたら、取り直すのを待つ。
 * 取れなくても画面は止めず、前に取れたものか first を返す。
 */
export function remembered<T>(name: string, load: () => Promise<T>, first: T, freshMs = 15_000): () => Promise<T> {
  const slot = kept.get(name) ?? {};
  kept.set(name, slot);
  const reload = () => (slot.loading ??= load()
    .catch((e: unknown) => {
      console.error(e);
      return slot.known ? slot.known.value : first;
    })
    .then((value) => {
      slot.known = { value, at: Date.now() };
      slot.loading = undefined;
      return value;
    })) as Promise<T>;
  return async () => {
    const age = slot.known ? Date.now() - slot.known.at : Infinity;
    if (!slot.known || age > freshMs * 4) return reload();
    if (age > freshMs) void reload();
    return slot.known.value as T;
  };
}

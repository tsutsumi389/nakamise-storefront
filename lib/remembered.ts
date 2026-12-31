/**
 * どの画面でも同じで、少し古くてもよいものを、すべての画面で待たないよう覚えておく。
 * 取れなくても画面は止めず、前に取れたものか first を返す。
 */
export function remembered<T>(load: () => Promise<T>, first: T, freshMs = 15_000): () => Promise<T> {
  let known: { value: T; at: number } | undefined;
  let loading: Promise<T> | undefined;
  const reload = () => (loading ??= load()
    .catch((e: unknown) => {
      console.error(e);
      return known ? known.value : first;
    })
    .then((value) => {
      known = { value, at: Date.now() };
      loading = undefined;
      return value;
    }));
  return async () => {
    if (!known) return reload();
    if (Date.now() - known.at > freshMs) void reload();
    return known.value;
  };
}

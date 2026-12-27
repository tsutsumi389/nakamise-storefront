// APIを呼ぶためのトークンを、期限が近づくまで使い回す。

export type Issued<T> = { token: string; expiresAt: number; extra: T };

const refreshBefore = 60_000;
const maxCached = 1_000;

/** issue は、key の人のトークンを取る処理。同時に呼ばれても、取得は1回にまとめる。 */
export function tokenCache<T>(issue: (key: string) => Promise<Issued<T>>) {
  const cache = new Map<string, Promise<Issued<T>>>();
  return {
    async get(key: string, now = Date.now()): Promise<Issued<T>> {
      const known = cache.get(key);
      if (known) {
        const current = await known.catch(() => undefined);
        if (current && current.expiresAt - refreshBefore > now) {
          cache.delete(key); // 最近使った順に並べ直す
          cache.set(key, known);
          return current;
        }
      }
      // 待っている間に、別の要求が取り直していれば、それを使う。
      const newer = cache.get(key);
      if (newer && newer !== known) return newer;
      const next = issue(key);
      cache.set(key, next);
      for (const oldest of cache.keys()) {
        if (cache.size <= maxCached) break;
        cache.delete(oldest);
      }
      try {
        return await next;
      } catch (e) {
        if (cache.get(key) === next) cache.delete(key);
        throw e;
      }
    },
    /** 拒否されたトークンや、ログアウトした人のトークンを捨てる。 */
    forget: (key: string) => void cache.delete(key),
  };
}

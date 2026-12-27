/** ログインが要る画面で、本文の代わりに出す。/login は先読みさせないため、Link を使わない。 */
export function LoginGate({ title, next }: { title: string; next: string }) {
  const to = encodeURIComponent(next);
  return (
    <div className="empty">
      <h1>{title}</h1>
      <p>会員だけが使えます。カートの中身は、ログインした後も残ります。</p>
      <div className="choices">
        <a className="button" href={`/login?next=${to}`}>ログイン</a>
        <a className="button quiet" href={`/login?register=1&next=${to}`}>会員登録</a>
      </div>
    </div>
  );
}

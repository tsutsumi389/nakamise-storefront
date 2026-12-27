"use client";

export default function ErrorPage() {
  return (
    <div className="empty">
      <h1>表示できませんでした</h1>
      <p>一時的な問題が起きています。少し待ってから、もう一度お試しください。</p>
      <button type="button" className="button" onClick={() => window.location.reload()}>もう一度表示する</button>
    </div>
  );
}

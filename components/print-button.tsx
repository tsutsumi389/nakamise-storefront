"use client";

export function PrintButton() {
  return <button type="button" className="button quiet no-print" onClick={() => window.print()}>印刷する</button>;
}

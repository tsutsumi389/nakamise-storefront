import assert from "node:assert/strict";
import { test } from "node:test";
import { securityHeaders } from "./security-headers.ts";

test("使い捨ての値を付けたスクリプトだけを許す", () => {
  const policy = securityHeaders({ nonce: "abc", https: true, development: false })["Content-Security-Policy"];
  const script = policy.split("; ").find((v) => v.startsWith("script-src"));
  assert.equal(script, "script-src 'self' 'nonce-abc' 'strict-dynamic'");
});

test("https で公開したときだけ、次からも https でつながせる", () => {
  assert.ok("Strict-Transport-Security" in securityHeaders({ nonce: "a", https: true, development: false }));
  assert.ok(!("Strict-Transport-Security" in securityHeaders({ nonce: "a", https: false, development: false })));
});

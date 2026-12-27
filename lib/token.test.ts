import assert from "node:assert/strict";
import { afterEach, beforeEach, mock, test } from "node:test";
import { forgetToken, guestToken } from "./token.ts";

const jwt = (exp: number) => `h.${Buffer.from(JSON.stringify({ exp })).toString("base64url")}.s`;
const now = 1_800_000_000_000;

beforeEach(() => {
  process.env.GUEST_TOKEN_URL = "http://auth.test/token";
  forgetToken();
});
afterEach(() => mock.restoreAll());

test("期限の1分前までは使い回し、過ぎたら取り直す", async () => {
  const fetched = mock.method(globalThis, "fetch", async () => new Response(jwt(now / 1000 + 600)));
  await guestToken(now);
  await guestToken(now + 500_000);
  assert.equal(fetched.mock.callCount(), 1);
  await guestToken(now + 545_000);
  assert.equal(fetched.mock.callCount(), 2);
});

test("失敗した結果は残さない", async () => {
  let status = 500;
  mock.method(globalThis, "fetch", async () => new Response(jwt(now / 1000 + 600), { status }));
  await assert.rejects(guestToken(now));
  status = 200;
  assert.ok(await guestToken(now));
});

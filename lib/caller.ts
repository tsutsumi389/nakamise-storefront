import "server-only";
import type { DescService } from "@bufbuild/protobuf";
import { type CallOptions, type Client, Code, ConnectError, createClient } from "@connectrpc/connect";
import { createConnectTransport } from "@connectrpc/connect-node";
import { env } from "./env";
import { guestTokens, memberTokens } from "./identity";
import { getMember } from "./session";

/** APIを呼ぶ人。 */
export type Caller = { token: string; forget: () => void };

export async function guest(id: string): Promise<Caller> {
  return { token: (await guestTokens.get(id)).token, forget: () => guestTokens.forget(id) };
}

export async function member(): Promise<Caller | undefined> {
  const m = await getMember();
  return m && { token: m.token, forget: () => memberTokens.forget(m.session) };
}

/** 会員だけができる操作で使う。画面を開いた後にログインが切れたときは、ここで止まる。 */
export async function mustMember(): Promise<Caller> {
  const m = await member();
  if (!m) throw new ConnectError("ログインしていません", Code.Unauthenticated);
  return m;
}

/** service を、caller として呼ぶ関数を作る。 */
export function callerOf<S extends DescService>(service: S) {
  let shared: Client<S> | undefined;
  return async <T>(caller: Caller, call: (c: Client<S>, o: CallOptions) => Promise<T>, timeoutMs?: number): Promise<T> => {
    shared ??= createClient(service, createConnectTransport({ baseUrl: env("API_URL"), httpVersion: "1.1", defaultTimeoutMs: 8_000 }));
    try {
      return await call(shared, { headers: { Authorization: `Bearer ${caller.token}` }, timeoutMs });
    } catch (e) {
      if (ConnectError.from(e).code === Code.Unauthenticated) caller.forget();
      throw e;
    }
  };
}

/** お客さまに見せる文。サービスが返した、直し方の分かる文だけをそのまま使う。 */
export function messageOf(e: unknown): string {
  const err = ConnectError.from(e);
  if ([Code.InvalidArgument, Code.FailedPrecondition, Code.AlreadyExists, Code.ResourceExhausted].includes(err.code)) return err.rawMessage;
  if (err.code === Code.Unauthenticated) return "ログインが切れました。もう一度ログインしてください。";
  console.error(e);
  return "通信に失敗しました。少し待ってから、もう一度お試しください。";
}

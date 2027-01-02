# nakamise-storefront

@README.md

## 検査

```sh
make check  # npm ci、lint、型、テスト、ビルド
npm run lint && npm run typecheck && npm test  # 直している間の短い確認
node --test lib/format.test.ts                 # 1つだけ試す
```

- `make check` は起動していなくても通ります。画面の動きは分からないので、見た目や操作を変えたら nakamise-platform の `make up` で開いて確かめます。
- 見た目を変えたら、スマートフォンの幅とPCの幅の両方を見ます。

## コードの場所

- `app/`: 画面。更新の操作は `app/actions.ts` の Server Action に置く。
- `components/`: 画面の部品。
- `lib/`: API の呼び出し（`api.ts`、`orders.ts`）、トークン、入力の確認、表示の整形。テストは同じ場所の `*.test.ts`。
- `proxy.ts`、`lib/security-headers.ts`: すべての画面に付ける、守りのヘッダー。
- `lib/seo.ts`、`lib/json-ld.ts`、`lib/sitemap.ts`: 検索エンジンに伝える情報。公開する画面を増やしたら、`listedPage`（`lib/listed.ts`）で題と正式なURLを付け、`app/sitemaps/pages` にも足す。本人だけの画面には `unlisted` を付ける。
- `app/tokens.css`、`app/globals.css`: 見た目の変数と共通の部品。

## 書き方

- API や Cookie を扱うファイルは、先頭で `server-only` を読み込みます。ブラウザーに混ざるとビルドが失敗します。
- 操作が要る部品だけを Client Component にします。
- テストは Node.js の標準の仕組みで動かします。テストする処理は、Next.js に依存しないファイルに分けます。
- 数量などの整数は、API の型に合わせて `bigint` で扱います。
- 画面の文、コメント、コミットの文は日本語で書きます。

## 他のリポジトリと合わせる変更

- APIの型を新しくするときは、nakamise-contracts の main に入ったコミットIDで `npm install https://codeload.github.com/tsutsumi389/nakamise-contracts/tar.gz/<コミットID>` を実行します。
- 動きを変えたら、main に入った後のコミットIDを nakamise-platform の `compose.yaml` の `storefront` に書きます。書くまで `make up` には反映されません。
- main に入れる前に全体で試すときは、nakamise-platform で `STOREFRONT_SRC=../nakamise-storefront make up` と `make e2e` を実行します。

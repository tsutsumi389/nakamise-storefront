# nakamise-storefront

お客さまの購入画面です。商品を探し、複数の店舗の商品をまとめて注文し、店舗ごとに取り消せます。

ログインの仕組みはまだありません。カートと注文の持ち主は、ブラウザーごとの番号（スクリプトから読めない Cookie）で見分けます。identity ができたら、会員のログインに置き換えます。

## 開発

[nakamise-platform](https://github.com/tsutsumi389/nakamise-platform) で `make up` を実行してから、次を実行します。

```sh
npm ci
API_URL=http://127.0.0.1:18080 \
GUEST_TOKEN_URL='http://127.0.0.1:18081/token?sub=guest&kind=member' \
VISITOR_TOKEN_URL='http://127.0.0.1:18081/token?kind=member' \
npm run dev
```

確認は `make check` です。

## 環境変数

| 名前 | 内容 |
|---|---|
| `API_URL` | API の入口 |
| `GUEST_TOKEN_URL` | 商品を見るための、全員で共通のトークンの取得先 |
| `VISITOR_TOKEN_URL` | カートと注文のための、ブラウザーごとのトークンの取得先。`sub` を付けて呼ぶ |

## 見た目

- 色、文字、余白、角の丸みは `app/tokens.css` の変数で決めます。画面ごとに色や大きさを直接書きません。
- ボタンやお知らせなどの共通の部品は `app/globals.css` の「部品」にあります。
- 朱色は、ブランドと、残りわずかの在庫やお知らせにだけ使います。
- 書体は LINE Seed JP（SIL Open Font License 1.1）です。自分のサーバーから配り、外部の書体サービスは使いません。

## 決まり

- 注文では、お客さまが確認した中身と支払額をそのまま送ります。変わっていたら注文せず、確認し直してもらいます。
- APIはサーバー側だけから呼びます。トークンをブラウザーに渡しません。
- APIの型は [nakamise-contracts](https://github.com/tsutsumi389/nakamise-contracts) から取り込みます。
- 商品の画像は店舗が登録したURLです。サーバーから取りに行かないよう、Next.js の画像の最適化は使いません。

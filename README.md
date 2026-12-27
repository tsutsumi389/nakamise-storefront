# nakamise-storefront

お客さまが商品を探す購入画面です。いまは、商品の一覧、検索、詳細、店舗の情報をログインなしで見られます。カートと注文はこれから作ります。

## 開発

[nakamise-platform](https://github.com/tsutsumi389/nakamise-platform) で `make up` を実行してから、次を実行します。

```sh
npm ci
API_URL=http://127.0.0.1:18080 \
GUEST_TOKEN_URL='http://127.0.0.1:18081/token?sub=guest&kind=member' \
npm run dev
```

確認は `make check` です。

## 環境変数

| 名前 | 内容 |
|---|---|
| `API_URL` | API の入口 |
| `GUEST_TOKEN_URL` | ログイン前に商品を見るためのトークンの取得先 |

## 見た目

- 色、文字、余白、角の丸みは `app/tokens.css` の変数で決めます。画面ごとに色や大きさを直接書きません。
- ボタンやお知らせなどの共通の部品は `app/globals.css` の「部品」にあります。
- 朱色は、ブランドと、残りわずかの在庫やお知らせにだけ使います。
- 書体は LINE Seed JP（SIL Open Font License 1.1）です。自分のサーバーから配り、外部の書体サービスは使いません。

## 決まり

- APIはサーバー側だけから呼びます。トークンをブラウザーに渡しません。
- APIの型は [nakamise-contracts](https://github.com/tsutsumi389/nakamise-contracts) から取り込みます。
- 商品の画像は店舗が登録したURLです。サーバーから取りに行かないよう、Next.js の画像の最適化は使いません。

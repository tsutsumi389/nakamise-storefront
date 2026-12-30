# nakamise-storefront

お客さまの購入画面です。商品を探し、複数の店舗の商品をまとめて注文し、店舗ごとに取り消せます。クーポンとポイント、お気に入り、レビュー、店舗とのやり取りも、ここで使います。

カートはログインの前から使えます。注文するときに、会員のログインが要ります。ログイン前のカートは、ログインすると会員のカートに合わさります。
ログインは [nakamise-identity](https://github.com/tsutsumi389/nakamise-identity) に任せ、この画面は、ログインを続けるための値をスクリプトから読めない Cookie に入れるだけです。

## 開発

[nakamise-platform](https://github.com/tsutsumi389/nakamise-platform) で `make up` を実行し、`docker compose stop storefront` で購入画面だけを止めてから、次を実行します。

```sh
npm ci
API_URL=http://127.0.0.1:18080 \
IDENTITY_URL=http://127.0.0.1:18081 \
CLIENT_SECRET=local-only \
PUBLIC_URL=http://127.0.0.1:13000 \
npm run dev -- -p 13000
```

確認は `make check` です。

## 環境変数

| 名前 | 内容 |
|---|---|
| `API_URL` | API の入口 |
| `IDENTITY_URL` | identity の場所 |
| `CLIENT_SECRET` | identity に登録した、この画面の秘密の値 |
| `PUBLIC_URL` | ブラウザーで開くURL。identity に登録したものと同じにする |

## 見た目

- 色、文字、余白、角の丸みは `app/tokens.css` の変数で決めます。画面ごとに色や大きさを直接書きません。
- ボタンやお知らせなどの共通の部品は `app/globals.css` の「部品」にあります。
- 朱色は、ブランドと、残りわずかの在庫やお知らせにだけ使います。
- 書体は LINE Seed JP（SIL Open Font License 1.1）です。自分のサーバーから配り、外部の書体サービスは使いません。

## 決まり

- 検索の条件、クーポン、使うポイントは、URLに持ちます。画面を読み直しても残ります。
- 商品の画面からカートに入れると、カートにある数に足します。在庫か、1つの商品の上限（99点）を超えるときは入れずに、あといくつ入れられるかを伝えます。カートの画面では、選んだ数に置き換えます。
- のし、包装、名入れなどは商品の画面で選び、同じ商品でも、選んだことごとに分けてカートに持ちます。店舗が選択肢を変えると、入れ直してもらいます。
- 送料と発送の期限は、注文手続きで選んだ届け先の都道府県（URLの `to`）と、店舗の決まりから order が計算します。
- 注文では、お客さまが確認した中身と支払額をそのまま送ります。変わっていたら注文せず、確認し直してもらいます。
- APIはサーバー側だけから呼びます。トークンをブラウザーに渡しません。
- APIの型は [nakamise-contracts](https://github.com/tsutsumi389/nakamise-contracts) から取り込みます。
- 画面には `proxy.ts` で守りのヘッダーを付けます。使い捨ての値（nonce）のないスクリプトは動きません。`<script>` を足すときは、`Content-Security-Policy` が許すかを確かめます。
- 商品の画像は店舗が登録したURLです。サーバーから取りに行かないよう、Next.js の画像の最適化は使いません。

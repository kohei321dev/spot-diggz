# spot-diggz Web UI

Status: 開発中（未公開）。

スケートボードができる施設を地図で探す Web UI。正本の[`data/facilities.json`](../data/facilities.json)から、`scripts/build-spots.mjs`が画面用のデータを作る。サーバーは使わず、静的ファイルを`out/`に書き出す。

## 起動

```sh
cd web
npm install
npm run dev
```

http://localhost:3000 を開く。`npm run build`と`npm run start`で本番用ビルドを確認できる。

## 使える機能

- 地図と一覧（スマホ、タブレット、PC に対応）
- キーワード検索、都道府県・距離・屋内・初心者OK・お気に入りの絞り込み
- 現在地または地名からの直線距離と近い順の並べ替え
- 施設詳細、確認日と情報の古さ、公式サイトと経路案内へのリンク
- お気に入り（端末のブラウザに保存）
- 問い合わせ、施設の登録・修正・削除の依頼（Google フォーム）。質問や選択肢を変えたら`src/lib/contact.ts`も合わせる
- Google アカウントでの登録、ログイン、ログアウト、退会。Firebase の設定があるビルドでだけ表示する。手元で試す手順は[運用](../docs/operations/README.md)を参照

現在地は送信も保存もしない。入力した地名だけを、場所を調べるために国土地理院の住所検索へ送る。市区町村名と町名に向いており、駅名は探せないことが多い。

## テスト

```sh
npm test            # 距離、情報の古さ、地名の判定
npm run build
npm run test:e2e    # スマホ、タブレット、PC の画面操作。手元の Chrome を使う
```

CI では`npm test`と`npm run build`を実行する。画面操作のテストは手元で実行する。

## 試作画面

会員、セッション募集、スポット提案は画面だけの試作で、送信も保存もしない。既定では表示しない。

```sh
NEXT_PUBLIC_PREVIEW=1 npm run dev
```

## 公開前に決めること

- 施設情報の再確認（動的情報は 2026-07-19 時点）
- 国土地理院の住所検索を継続利用してよいか（利用条件と負荷）
- 地図タイルの提供元と利用条件（現在は OpenStreetMap の標準タイル）

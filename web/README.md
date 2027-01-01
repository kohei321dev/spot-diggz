# spot-diggz Web UI

Status: 開発中（未公開）。

スケートボードができる施設を地図で探す Web UI。正本の[`data/facilities.json`](../data/facilities.json)から、`scripts/build-spots.mjs`が画面用のデータを作る。Go API にはまだ接続していない。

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
- 現在地からの直線距離と近い順の並べ替え（現在地は保存しない）
- 施設詳細、確認日、公式サイトと経路案内へのリンク
- お気に入り（端末のブラウザに保存）

## 試作画面

ログイン、会員、セッション募集、スポット提案は画面だけの試作で、送信も保存もしない。既定では表示しない。

```sh
NEXT_PUBLIC_PREVIEW=1 npm run dev
```

## 公開前に決めること

- 施設情報の再確認（動的情報は 2026-07-19 時点）
- 地図タイルの提供元と利用条件（現在は OpenStreetMap の標準タイル）

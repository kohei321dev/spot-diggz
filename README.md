# spot-diggz

スケートボードができる施設を、地図で探せる Web サイト。自治体や運営者の公式情報をもとに、場所、営業時間、料金、ルールをまとめている。

**状態: 開発中。まだ公開していない。** 公開までの残り作業は [#324](https://github.com/kohei321dev/spot-diggz/issues/324) で管理する。

## 起動

Node.js 22.18 以上が必要。

```sh
cd web
npm install
npm run dev
```

http://localhost:3000 を開く。使える機能とテストは [web/README.md](web/README.md) を参照。

## 構成

| 場所 | 内容 |
| --- | --- |
| `web/` | Web サイト（Next.js） |
| `data/facilities.json` | 掲載する施設の正本。5府県31施設。営業情報の確認日は、8施設が 2027-01-01、残りは 2026-07-19 |
| `data/survey-facilities.json` | 全国調査で見つけた62施設。位置は住所からの目安で、内容は出典ページで裏付けが取れたものだけ載せる |
| `data/facility-candidates.json` | 情報が足りず、掲載を保留している施設 |
| `internal/facility/` | 施設データの形式と鮮度の検査（Go） |
| `cmd/catalogcheck/` | 施設情報の確認期限を調べる |
| `cmd/skateparksync/` | 調査結果の形式を検査し、手元の一覧にまとめる |
| `infra/` | Google Cloud と CircleCI の連携の設定（Terraform） |
| `docs/` | [文書の一覧](docs/README.md) |

## よく使うコマンド

```sh
make test             # 施設データの検査ツールのテスト
make verify-catalog   # 施設情報の確認期限。現在は期限切れのため失敗する
make verify-docs      # 文書のリンク切れ
```

## 今後の拡張

月額100円の会員向けに、イベントとスポットの登録機能を予定している（[#328](https://github.com/kohei321dev/spot-diggz/issues/328)）。未実装で、画面の試作だけがある。

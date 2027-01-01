# 施設データの保守手順

- Status: Current
- 仕様: [施設データの仕様](../specifications/facility-data.md)

## 候補を集める

全国の下調べには [Muse 用プロンプト](../research/muse-facility-prompt-nationwide.md) を使う。結果は候補であり、そのまま掲載しない。

受け取った `seed.json` は、`skateparksync` で形式を検査できる。手順はプロンプトの文書にある。この検査は形式だけが対象で、内容の正しさは確認しない。

## 追加、更新する

1. 施設の公式ページを開き、名称、住所、営業時間、料金、予約、ルール、スケートボードの可否を確認する。
2. 座標が施設の場所と合っているか、地図で確認する。住所検索で得た座標は、広い公園では数百メートルずれることがある。
3. `data/facilities.json` を更新する。既存の施設 ID は変えず、同じ施設を重複させない。
4. 確認した項目の分だけ日時を更新する。営業時間や料金は `dynamicVerifiedAt`、場所や設備は `stableVerifiedAt`。
5. 根拠が足りない施設は `data/facility-candidates.json` に、足りない内容と確認した URL を書く。
6. 出典、変更点、確認日を Pull Request に書く。公式ページの長文や画像は転載しない。

`data/facility-candidates.json` は、調査日と件数を [`candidate_ledger_test.go`](../../internal/facility/candidate_ledger_test.go) で固定している。候補や掲載件数を変えるときは、テストの期待値も合わせて更新する。

## 確認する

```sh
make test
make verify-catalog
cd web && npm test && npm run build
```

`make verify-catalog` は、7 日後の時点でも全施設が期限内かを調べる。失敗したときは公式ページを確認し直す。確認せずに日時だけを更新しない。

## 誤りが見つかったとき

公式情報で確認できるまで、その施設を `data/facilities.json` から外し、保留の一覧へ移す。

# 施設データの仕様

- Status: Current

正本は [`data/facilities.json`](../../data/facilities.json)。正確な項目名、型、検査条件は [`internal/facility/model.go`](../../internal/facility/model.go) と [`internal/facility/catalog.go`](../../internal/facility/catalog.go) を正とする。

Web サイトは、ビルド時に [`build-spots.mjs`](../../web/scripts/build-spots.mjs) で必要な項目だけを取り出して表示する。実行中に外部から施設情報を取り込むことはない。

## 掲載の条件

- 自治体、指定管理者、施設運営者の公開ページで、スケートボードができることを確認している。
- 名称、住所、座標、料金、予約、利用ルールを確認している。
- 都道府県は 47 都道府県の正式名称で書く。
- 不明な項目を「無料」や「予約不要」で補わない。根拠が足りない施設は `data/facility-candidates.json` で保留にする。
- 日本語と英語の説明の意味をそろえる。画面に出すのは今のところ日本語だけ。

## 営業時間の状態

| `hoursStatus` | 意味 | 条件 |
| --- | --- | --- |
| `known`、または省略 | 営業時間が分かる | 曜日ごとの時刻が必要 |
| `not_applicable` | 営業時間の決まりがないと公式情報で確認した | パーク外の滑走場所だけ。根拠の URL と説明が必要 |
| `unknown` | 確認できない | 事前確認が必要な施設として扱い、説明を付ける |

公開していないだけの営業時間は `unknown` にする。`not_applicable` は 24 時間使えるという意味ではない。

現在の Web 版が表示に対応しているのは `known` だけ。ほかの状態の施設を追加する前に、画面側の対応が必要。

## 一般利用の状態

| `generalUseStatus` | 画面の表示 |
| --- | --- |
| `regular` | 一般利用あり |
| `limited` | 利用条件あり |
| `schedule_check_required` | 利用日の事前確認が必要 |

## 鮮度

| 情報 | 確認日の項目 | 期限 |
| --- | --- | --- |
| 営業時間、料金、予約、休場、ルール | `dynamicVerifiedAt` | 30 日 |
| 名称、住所、座標、設備、アクセス | `stableVerifiedAt` | 180 日 |

期限を過ぎた施設も掲載は続け、詳細画面の注意を強める。実際に確認していないのに日時だけを新しくしない。

## 動画と SNS

- YouTube 動画は施設ごとに 1 件まで、Instagram と X は公式プロフィールを各 1 件まで登録できる。
- 投稿、ハッシュタグ、写真は収集しない。スクレイピングもしない。
- 施設の事実の根拠には使わない。現在の Web 版では表示していない。

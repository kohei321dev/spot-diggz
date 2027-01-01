# 文書の進め方

- Status: Current

## 更新する条件

次の内容が変わるときは、同じ Pull Request で文書も更新する。変わらないときは、その理由を Pull Request に書く。

| 変更 | 更新する文書 |
| --- | --- |
| 目的、対象、提供方針 | `README.md`、判断の記録 |
| 画面の機能、起動、テスト | `web/README.md` |
| 施設データの項目、条件、期限 | `docs/specifications/facility-data.md` |
| 施設の追加と再確認の手順 | `docs/guides/catalog-maintenance.md` |
| 公開、復旧、監視 | `docs/operations/`、`docs/process/release.md` |
| Issue、Pull Request、承認の進め方 | `docs/process/` |

長く残る判断、データの扱い、安全性、運用の変更は、[判断の記録](../decisions/README.md)にも理由を残す。

## 書き方

- 実装、確認済みの運用、予定、未確認を区別して書く。
- 根拠が足りないことは、未確認と書く。
- ファイル名は英小文字とハイフンで付ける。日付や版番号は、調査記録を除いて付けない。
- 使わなくなった文書は削除し、Git の履歴で確認する。別の場所へ複製しない。
- secret、非公開 URL、個人情報、正確な現在地、外部サービスの応答やログをそのまま書かない。

## 確認

```sh
make verify-docs
```

リポジトリ内のリンク切れを調べる。内容の正しさは確認しないため、関係する実装と見比べる。

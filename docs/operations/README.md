# SpotDiggz Operations

- Status: Drafting index

> 2026-12-14の方針転換に伴い、旧方向の運用文書は[`../archive/2026-12-bot-api-era/operations/`](../archive/2026-12-bot-api-era/README.md)へ移動した。旧pathには互換スタブを残している。新方向の運用手順は起草中。

Production、local、CIのdeploy、monitoring、incident、rollback、data maintenanceを管理します。Secret値、private URL、個人情報、正確な現在地、raw logは記載しません。

## Index

| Runbook | Trigger | Owner | Status |
| --- | --- | --- | --- |
| 公開先の確認状況 | 本番提供状況の確認 | owner | Drafting（旧版はarchive） |
| deploy・rollback手順 | release・incident時 | release owner | Drafting |
| 監視・通知設定 | 運用開始時 | operator | Drafting |

管理画面を使う初回認証・設定は[`../guides/`](../guides/README.md)、release承認flowは[`../process/release.md`](../process/release.md)を参照します。
